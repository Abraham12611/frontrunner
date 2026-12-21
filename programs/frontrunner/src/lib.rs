use anchor_lang::prelude::*;

use anchor_lang::system_program::{transfer, Transfer};

use ephemeral_rollups_sdk::access_control::{
    instructions::{CloseEphemeralPermissionCpi, CreateEphemeralPermissionCpi, UpdateEphemeralPermissionCpi},
    structs::{EphemeralMembersArgs, EphemeralPermission, Member, PERMISSION_SEED, TX_BALANCES_FLAG, TX_LOGS_FLAG, TX_MESSAGE_FLAG},
};
use ephemeral_rollups_sdk::anchor::{commit, delegate, ephemeral, vrf, vrf_callback};
use ephemeral_rollups_sdk::consts::{EPHEMERAL_VAULT_ID, MAGIC_PROGRAM_ID, PERMISSION_PROGRAM_ID};
use ephemeral_rollups_sdk::cpi::DelegateConfig;
use ephemeral_rollups_sdk::crank::hydra::{ephemeral as hydra_cpi, CreateArgs};
use ephemeral_rollups_sdk::ephem::MagicIntentBundleBuilder;
use ephemeral_rollups_sdk::ephemeral_accounts::rent as ephemeral_rent;
use ephemeral_rollups_sdk::vrf::{
    consts::{program_identity_pubkey, DEFAULT_QUEUE},
    instructions::{create_request_randomness_ix_const, RequestRandomnessParams},
    types::SerializableAccountMeta,
};
use hydra_api::instruction::{SchedMeta, ScheduledIx};

pub mod consts;
pub mod errors;
pub mod feeds;
pub mod logic;
pub mod state;

use consts::*;
use errors::E;
use feeds::POOL_FEEDS;
use state::*;

declare_id!("3hQEkcT2bcmjicgzCjXzgxKQJDHBaR4yb3jjZ6UhMkiv");

const PROGRAM_IDENTITY: Pubkey = program_identity_pubkey(&crate::ID);

#[event]
pub struct MatchCreated {
    pub id: u64,
}
#[event]
pub struct BoardDealt {
    pub id: u64,
    pub board: [u8; 8],
}
#[event]
pub struct DraftStarted {
    pub id: u64,
    pub draft_end: i64,
    pub end: i64,
}
#[event]
pub struct PickSubmitted {
    pub id: u64,
    pub player: Pubkey,
}
#[event]
pub struct Locked {
    pub id: u64,
    pub entry_px: [i64; 8],
}
#[event]
pub struct Moved {
    pub id: u64,
    pub player: Pubkey,
    pub kind: u8,
    pub leg: u8,
}
#[event]
pub struct Settled {
    pub id: u64,
    pub scores: [i64; 4],
    pub winner_mask: u8,
}
#[event]
pub struct Paid {
    pub id: u64,
    pub winner_mask: u8,
    pub amount: u64,
}

fn now() -> Result<i64> {
    Ok(Clock::get()?.unix_timestamp)
}

fn read_price(feed: &AccountInfo, pool_idx: u8, now: i64) -> Result<i64> {
    require!((pool_idx as usize) < POOL_SIZE, E::WrongFeed);
    require_keys_eq!(*feed.key, POOL_FEEDS[pool_idx as usize], E::WrongFeed);
    require_keys_eq!(*feed.owner, ORACLE_PROGRAM, E::WrongFeed);
    let d = feed.try_borrow_data()?;
    let (price, publish_time) = logic::decode_feed(&d).ok_or(E::BadFeed)?;
    require!(price > 0, E::BadPrice);
    require!(now - publish_time <= PRICE_MAX_AGE_S, E::StalePrice);
    Ok(price)
}

fn pay<'info>(sp: Pubkey, from: AccountInfo<'info>, to: AccountInfo<'info>, amt: u64) -> Result<()> {
    transfer(CpiContext::new(sp, Transfer { from, to }), amt)
}

fn move_lamports(from: &AccountInfo, to: &AccountInfo, amount: u64) -> Result<()> {
    **from.try_borrow_mut_lamports()? = from.lamports().checked_sub(amount).ok_or(ProgramError::InsufficientFunds)?;
    **to.try_borrow_mut_lamports()? = to.lamports().checked_add(amount).ok_or(ProgramError::ArithmeticOverflow)?;
    Ok(())
}

#[ephemeral]
#[program]
pub mod frontrunner {
    use super::*;

    // ---------------------------------------------------------------- base layer

    pub fn initialize(ctx: Context<Initialize>, treasury: Pubkey) -> Result<()> {
        let c = &mut ctx.accounts.config;
        c.admin = ctx.accounts.admin.key();
        c.treasury = treasury;
        c.paused = false;
        c.bump = ctx.bumps.config;
        let h = &mut ctx.accounts.house;
        h.bump = ctx.bumps.house;
        Ok(())
    }

    pub fn set_paused(ctx: Context<AdminOnly>, paused: bool) -> Result<()> {
        ctx.accounts.config.paused = paused;
        Ok(())
    }

    pub fn create_match(ctx: Context<CreateMatch>, id: u64, mode: u8, stake: u64, client_seed: u8) -> Result<()> {
        require!(!ctx.accounts.config.paused, E::Paused);
        require!(STAKES.contains(&stake), E::BadStake);
        require!(mode == MODE_HOUSE || mode == MODE_DUEL, E::BadMode);
        let t = now()?;
        let creator = ctx.accounts.creator.key();
        let match_key = ctx.accounts.match_acc.key();

        {
            let m = &mut ctx.accounts.match_acc;
            m.id = id;
            m.creator = creator;
            m.mode = mode;
            m.status = ST_OPEN;
            m.stake = stake;
            m.n_players = 1;
            m.players = [Pubkey::default(); 4];
            m.players[0] = creator;
            m.created_ts = t;
            m.bump = ctx.bumps.match_acc;
        }
        {
            let v = &mut ctx.accounts.vault;
            v.match_key = match_key;
            v.stake = stake;
            v.players = [Pubkey::default(); 4];
            v.players[0] = creator;
            v.n = 1;
            v.created_ts = t;
            v.bump = ctx.bumps.vault;
        }
        {
            let p = &mut ctx.accounts.pick;
            p.match_key = match_key;
            p.owner = creator;
            p.bump = ctx.bumps.pick;
        }

        let sp = ctx.accounts.system_program.key();
        let pay = |to: AccountInfo<'_>, amt: u64| -> Result<()> {
            transfer(CpiContext::new(sp, Transfer { from: ctx.accounts.creator.to_account_info(), to }), amt)
        };
        let cr = ctx.accounts.creator.to_account_info();
        pay(sp, cr.clone(), ctx.accounts.vault.to_account_info(), stake)?;
        pay(sp, cr.clone(), ctx.accounts.match_acc.to_account_info(), RENT_MATCH)?;
        pay(sp, cr, ctx.accounts.pick.to_account_info(), RENT_PICK)?;

        let ix = create_request_randomness_ix_const(
            RequestRandomnessParams {
                payer: creator,
                oracle_queue: ctx.accounts.oracle_queue.key(),
                callback_program_id: crate::ID,
                callback_discriminator: instruction::CallbackDeal::DISCRIMINATOR.to_vec(),
                caller_seed: [client_seed; 32],
                accounts_metas: Some(vec![
                    SerializableAccountMeta { pubkey: match_key, is_signer: false, is_writable: true },
                    SerializableAccountMeta { pubkey: ctx.accounts.vault.key(), is_signer: false, is_writable: true },
                    SerializableAccountMeta { pubkey: ctx.accounts.house.key(), is_signer: false, is_writable: true },
                ]),
                callback_args: Some(vec![client_seed]),
            },
            PROGRAM_IDENTITY,
        );
        ctx.accounts.invoke_signed_vrf(&ctx.accounts.creator.to_account_info(), &ix)?;
        emit!(MatchCreated { id });
        Ok(())
    }

    pub fn callback_deal(ctx: Context<CallbackDeal>, randomness: [u8; 32], _client_seed: u8) -> Result<()> {
        let m = &mut ctx.accounts.match_acc;
        if m.board_ready {
            return Ok(());
        }
        m.board = logic::deal_board(&randomness);
        m.vrf_seed = logic::sha(&[&randomness, &m.id.to_le_bytes()]);
        m.board_ready = true;
        if m.mode == MODE_HOUSE {
            let h = ctx.accounts.house.to_account_info();
            let rent_min = Rent::get()?.minimum_balance(h.data_len());
            require!(h.lamports().saturating_sub(rent_min) >= 5 * m.stake, E::HouseUnderfunded);
            move_lamports(&h, &ctx.accounts.vault.to_account_info(), m.stake)?;
            m.players[1] = h.key();
            m.n_players = 2;
            ctx.accounts.vault.players[1] = h.key();
            ctx.accounts.vault.n = 2;
            ctx.accounts.house.matches += 1;
            m.status = ST_READY;
        }
        emit!(BoardDealt { id: m.id, board: m.board });
        Ok(())
    }

    pub fn join_match(ctx: Context<JoinMatch>) -> Result<()> {
        let joiner = ctx.accounts.joiner.key();
        let match_key = ctx.accounts.match_acc.key();
        let m = &mut ctx.accounts.match_acc;
        require!(m.status == ST_OPEN && m.mode == MODE_DUEL, E::WrongStatus);
        require!(m.board_ready, E::BoardNotReady);
        require!(m.n_players == 1, E::AlreadyJoined);
        require!(m.players[0] != joiner, E::AlreadyJoined);
        m.players[1] = joiner;
        m.n_players = 2;
        m.status = ST_READY;
        let stake = m.stake;
        let v = &mut ctx.accounts.vault;
        v.players[1] = joiner;
        v.n = 2;
        let p = &mut ctx.accounts.pick;
        p.match_key = match_key;
        p.owner = joiner;
        p.bump = ctx.bumps.pick;
        let sp = ctx.accounts.system_program.key();
        let from = ctx.accounts.joiner.to_account_info();
        for (to, amt) in [
            (ctx.accounts.vault.to_account_info(), stake),
            (ctx.accounts.pick.to_account_info(), RENT_PICK),
        ] {
            transfer(CpiContext::new(sp, Transfer { from: from.clone(), to }), amt)?;
        }
        Ok(())
    }

    pub fn cancel_open(ctx: Context<CancelOpen>) -> Result<()> {
        let m = &mut ctx.accounts.match_acc;
        require!(m.status == ST_OPEN, E::WrongStatus);
        require_keys_eq!(m.creator, ctx.accounts.creator.key(), E::NotPlayer);
        m.status = ST_CANCELLED;
        let v = &mut ctx.accounts.vault;
        require!(!v.paid && !v.refunded, E::AlreadyPaid);
        v.refunded = true;
        let stake = v.stake;
        move_lamports(&v.to_account_info(), &ctx.accounts.creator.to_account_info(), stake)?;
        Ok(())
    }

    pub fn delegate_match(ctx: Context<DelegateMatch>, id: u64) -> Result<()> {
        {
            let data = ctx.accounts.match_acc.try_borrow_data()?;
            // status byte offset: 8 disc + 8 id + 32 creator + 1 mode
            require!(data.len() > 50 && data[8 + 8 + 32 + 1] == ST_READY, E::WrongStatus);
        }
        ctx.accounts.delegate_match_acc(
            &ctx.accounts.payer,
            &[SEED_MATCH, &id.to_le_bytes()],
            DelegateConfig { validator: ctx.accounts.validator.as_ref().map(|v| v.key()), ..Default::default() },
        )?;
        Ok(())
    }

    pub fn delegate_pick(ctx: Context<DelegatePick>, match_key: Pubkey, owner: Pubkey) -> Result<()> {
        ctx.accounts.delegate_pick(
            &ctx.accounts.payer,
            &[SEED_PICK, match_key.as_ref(), owner.as_ref()],
            DelegateConfig { validator: ctx.accounts.validator.as_ref().map(|v| v.key()), ..Default::default() },
        )?;
        Ok(())
    }

    // ---------------------------------------------------------------- rollup (TEE)

    /// remaining: [pick x H][permission x H][feed x 8]
    pub fn begin_draft<'info>(ctx: Context<'info, BeginDraft<'info>>) -> Result<()> {
        let t = now()?;
        let match_key = ctx.accounts.match_acc.key();
        let house = ctx.accounts.house_key();
        let (id, creator, bump, board, humans) = {
            let m = &ctx.accounts.match_acc;
            require!(m.status == ST_READY, E::WrongStatus);
            (m.id, m.creator, m.bump, m.board, m.humans(&house))
        };
        let rem = ctx.remaining_accounts;
        require!(rem.len() == humans * 2 + BOARD_SIZE, E::BadAccounts);
        let picks = &rem[..humans];
        let perms = &rem[humans..humans * 2];
        let feeds = &rem[humans * 2..];
        check_feeds(feeds, &board)?;

        for i in 0..humans {
            let pk = Account::<Pick>::try_from(&picks[i])?;
            require_keys_eq!(pk.match_key, match_key, E::BadAccounts);
            let (perm_pda, _) = EphemeralPermission::find_pda(&picks[i].key());
            require_keys_eq!(perms[i].key(), perm_pda, E::BadAccounts);
            let seeds: &[&[u8]] = &[SEED_PICK, match_key.as_ref(), pk.owner.as_ref(), &[pk.bump]];
            CreateEphemeralPermissionCpi {
                payer: picks[i].clone(),
                permissioned_account: picks[i].clone(),
                permission: perms[i].clone(),
                vault: ctx.accounts.ephemeral_vault.to_account_info(),
                magic_program: ctx.accounts.magic_program.to_account_info(),
                permission_program: ctx.accounts.permission_program.to_account_info(),
                args: EphemeralMembersArgs {
                    is_private: true,
                    members: vec![Member { flags: TX_LOGS_FLAG | TX_MESSAGE_FLAG | TX_BALANCES_FLAG, pubkey: pk.owner }],
                },
            }
            .invoke_signed(&[seeds])?;
        }

        // crank: one idempotent tick per second
        let mut metas: Vec<SchedMeta> = vec![
            SchedMeta::writable(match_key.to_bytes()),
            SchedMeta::readonly(PERMISSION_PROGRAM_ID.to_bytes()),
            SchedMeta::readonly(MAGIC_PROGRAM_ID.to_bytes()),
            SchedMeta::writable(EPHEMERAL_VAULT_ID.to_bytes()),
        ];
        for p in picks {
            metas.push(SchedMeta::writable(p.key().to_bytes()));
        }
        for p in perms {
            metas.push(SchedMeta::writable(p.key().to_bytes()));
        }
        for f in feeds {
            metas.push(SchedMeta::readonly(f.key().to_bytes()));
        }
        let data = anchor_lang::InstructionData::data(&instruction::Tick {});
        let seed = logic::sha(&[b"tick", match_key.as_ref()]);
        let slot = Clock::get()?.slot;
        hydra_cpi::create(
            &ctx.accounts.match_acc.to_account_info(),
            &ctx.accounts.crank.to_account_info(),
            &ctx.accounts.ephemeral_vault.to_account_info(),
            &ctx.accounts.magic_program.to_account_info(),
            &CreateArgs {
                seed,
                authority: creator.to_bytes(),
                start_slot: slot + TICK_INTERVAL_SLOTS * (DRAFT_SECS as u64 - 1),
                interval_slots: TICK_INTERVAL_SLOTS,
                remaining: TICK_COUNT,
                priority_tip: 0,
                cu_limit: 0,
                scheduled: &[ScheduledIx { program_id: crate::ID.to_bytes(), metas: &metas, data: &data }],
            },
            &[&[SEED_MATCH, &id.to_le_bytes(), &[bump]]],
        )?;

        let m = &mut ctx.accounts.match_acc;
        m.crank = ctx.accounts.crank.key();
        m.draft_start_ts = t;
        m.draft_end_ts = t + DRAFT_SECS;
        m.end_ts = t + DRAFT_SECS + LIVE_SECS;
        m.status = ST_DRAFTING;
        emit!(DraftStarted { id, draft_end: m.draft_end_ts, end: m.end_ts });
        Ok(())
    }

    pub fn submit_picks(ctx: Context<SubmitPicks>, legs: [LegInput; 3]) -> Result<()> {
        let t = now()?;
        let m = &mut ctx.accounts.match_acc;
        require!(m.status == ST_DRAFTING && t < m.draft_end_ts, E::TooLate);
        let owner = ctx.accounts.owner.key();
        let idx = (0..m.n_players as usize).find(|i| m.players[*i] == owner).ok_or(E::NotPlayer)?;
        let inp = [
            (legs[0].slot, legs[0].dir, legs[0].lev),
            (legs[1].slot, legs[1].dir, legs[1].lev),
            (legs[2].slot, legs[2].dir, legs[2].lev),
        ];
        require!(logic::legs_valid(&inp), E::BadLeg);
        let p = &mut ctx.accounts.pick;
        for i in 0..3 {
            p.legs[i] = Leg { slot: legs[i].slot, dir: legs[i].dir, lev: legs[i].lev, flags: 0, base_px: 0, base_val: LEG_START_PTS };
        }
        p.submitted = true;
        m.submitted_mask |= 1 << idx;
        emit!(PickSubmitted { id: m.id, player: owner });
        Ok(())
    }

    /// Idempotent. remaining: [pick x H][permission x H][feed x 8]
    pub fn tick<'info>(ctx: Context<'info, Tick<'info>>) -> Result<()> {
        let t = now()?;
        let match_key = ctx.accounts.match_acc.key();
        let house = ctx.accounts.house_key();
        let (status, draft_end, end_ts, board, humans) = {
            let m = &ctx.accounts.match_acc;
            (m.status, m.draft_end_ts, m.end_ts, m.board, m.humans(&house))
        };
        let rem = ctx.remaining_accounts;
        if rem.len() != humans * 2 + BOARD_SIZE {
            return Ok(());
        }
        let picks = &rem[..humans];
        let perms = &rem[humans..humans * 2];
        let feeds = &rem[humans * 2..];

        let read_all = |t: i64| -> Option<[i64; 8]> {
            let mut px = [0i64; 8];
            for i in 0..8 {
                px[i] = read_price(&feeds[i], board[i], t).ok()?;
            }
            Some(px)
        };

        if status == ST_DRAFTING && t >= draft_end {
            let px = match read_all(t) {
                Some(p) => p,
                None => return Ok(()),
            };
            let slot = Clock::get()?.slot;
            // House legs
            {
                let m = &mut ctx.accounts.match_acc;
                m.entry_px = px;
                if m.mode == MODE_HOUSE {
                    let seed = logic::sha(&[&m.vrf_seed, &slot.to_le_bytes(), &t.to_le_bytes(), house.as_ref()]);
                    let (persona, mut legs) = logic::gen_legs(&seed, &m.board);
                    for l in legs.iter_mut() {
                        l.base_px = px[l.slot as usize];
                    }
                    m.house_persona = persona;
                    m.house_legs = legs;
                }
            }
            for i in 0..humans {
                let mut pk = Account::<Pick>::try_from(&picks[i])?;
                if !pk.submitted {
                    let seed = logic::sha(&[&ctx.accounts.match_acc.vrf_seed, &slot.to_le_bytes(), &t.to_le_bytes(), pk.owner.as_ref()]);
                    let (_, legs) = logic::gen_legs(&seed, &board);
                    pk.legs = legs;
                    pk.submitted = true;
                }
                for l in pk.legs.iter_mut() {
                    l.base_px = px[l.slot as usize];
                }
                pk.exit(&crate::ID)?;
                // reveal: flip the permission public
                let seeds: &[&[u8]] = &[SEED_PICK, match_key.as_ref(), pk.owner.as_ref(), &[pk.bump]];
                UpdateEphemeralPermissionCpi {
                    payer: picks[i].clone(),
                    permissioned_account: picks[i].clone(),
                    permission: perms[i].clone(),
                    vault: ctx.accounts.ephemeral_vault.to_account_info(),
                    magic_program: ctx.accounts.magic_program.to_account_info(),
                    permission_program: ctx.accounts.permission_program.to_account_info(),
                    authority: picks[i].clone(),
                    authority_is_signer: false,
                    args: EphemeralMembersArgs { is_private: false, members: vec![] },
                }
                .invoke_signed(&[seeds])?;
            }
            let m = &mut ctx.accounts.match_acc;
            m.status = ST_LIVE;
            emit!(Locked { id: m.id, entry_px: px });
            return Ok(());
        }

        if status == ST_LIVE {
            let px = match read_all(t) {
                Some(p) => p,
                None => return Ok(()),
            };
            if t >= end_ts {
                let n = ctx.accounts.match_acc.n_players as usize;
                let mut scores = [0i64; 4];
                for i in 0..humans {
                    let pk = Account::<Pick>::try_from(&picks[i])?;
                    let idx = (0..n).find(|k| ctx.accounts.match_acc.players[*k] == pk.owner).ok_or(E::NotPlayer)?;
                    scores[idx] = logic::portfolio(&pk.legs, &px, pk.fees_paid);
                }
                let m = &mut ctx.accounts.match_acc;
                if m.mode == MODE_HOUSE {
                    scores[1] = logic::portfolio(&m.house_legs, &px, 0);
                }
                m.exit_px = px;
                m.scores = scores;
                m.winner_mask = logic::winner_mask(&scores, n);
                m.settled_ts = t;
                m.status = ST_SETTLED;
                emit!(Settled { id: m.id, scores, winner_mask: m.winner_mask });
            } else {
                // persistent liquidation: mark legs dead as soon as value hits zero
                for i in 0..humans {
                    let mut pk = Account::<Pick>::try_from(&picks[i])?;
                    let mut changed = false;
                    for l in pk.legs.iter_mut() {
                        if l.flags & (F_CASHED | F_DEAD) == 0 && logic::leg_value(l, px[l.slot as usize & 7]) == 0 {
                            l.flags |= F_DEAD;
                            l.base_val = 0;
                            changed = true;
                        }
                    }
                    if changed {
                        pk.exit(&crate::ID)?;
                    }
                }
                let m = &mut ctx.accounts.match_acc;
                if m.mode == MODE_HOUSE {
                    for l in m.house_legs.iter_mut() {
                        if l.flags & (F_CASHED | F_DEAD) == 0 && logic::leg_value(l, px[l.slot as usize & 7]) == 0 {
                            l.flags |= F_DEAD;
                            l.base_val = 0;
                        }
                    }
                }
            }
        }
        Ok(())
    }

    pub fn play_move(ctx: Context<PlayMove>, kind: u8, leg: u8, arg: u8) -> Result<()> {
        let t = now()?;
        let m = &ctx.accounts.match_acc;
        require!(m.status == ST_LIVE, E::WrongStatus);
        require!(t < m.end_ts - MOVES_CLOSE_S, E::TooLate);
        let p = &mut ctx.accounts.pick;
        require!(leg < 3, E::BadLeg);
        require!(t - p.last_move_ts >= MOVE_COOLDOWN_S, E::Cooldown);
        require!(p.moves_used < MAX_MOVES, E::NoMovesLeft);
        let l = p.legs[leg as usize];
        require!(l.flags & (F_CASHED | F_DEAD) == 0, E::LegFrozen);
        let px = read_price(&ctx.accounts.feed_cur, m.board[l.slot as usize & 7], t)?;
        let cur = logic::leg_value(&l, px);
        if kind == MV_BOOST {
            require!(p.boosts_used < MAX_BOOSTS, E::BoostUsed);
        }
        let nl = &mut p.legs[leg as usize];
        if cur <= 0 {
            nl.flags |= F_DEAD;
            nl.base_val = 0;
            return Ok(());
        }
        let mut boosted = false;
        match kind {
            MV_CASH => {
                nl.base_val = cur;
                nl.flags |= F_CASHED;
            }
            MV_FLIP => {
                nl.base_val = cur;
                nl.base_px = px;
                nl.dir = -nl.dir;
            }
            MV_BOOST => {
                nl.base_val = cur;
                nl.base_px = px;
                nl.lev = (nl.lev as u32 * 2).min(LEV_MAX as u32) as u8;
                boosted = true;
            }
            MV_SWAP => {
                require!(arg < BOARD_SIZE as u8 && arg != l.slot, E::BadLeg);
                let npx = read_price(&ctx.accounts.feed_new, m.board[arg as usize], t)?;
                nl.base_val = cur;
                nl.base_px = npx;
                nl.slot = arg;
            }
            _ => return err!(E::BadLeg),
        }
        if boosted {
            p.boosts_used += 1;
        }
        p.fees_paid += MOVE_FEE_PTS;
        p.moves_used += 1;
        p.last_move_ts = t;
        emit!(Moved { id: m.id, player: p.owner, kind, leg });
        Ok(())
    }

    /// remaining: [pick x H][permission x H]
    pub fn finalize<'info>(ctx: Context<'info, Finalize<'info>>) -> Result<()> {
        let match_key = ctx.accounts.match_acc.key();
        let house = ctx.accounts.house_key();
        let humans = {
            let m = &mut ctx.accounts.match_acc;
            require!(m.status == ST_SETTLED, E::WrongStatus);
            m.status = ST_FINALIZED;
            m.humans(&house)
        };
        let rem = ctx.remaining_accounts;
        require!(rem.len() == humans * 2, E::BadAccounts);
        for i in 0..humans {
            let pk = Account::<Pick>::try_from(&rem[i])?;
            let seeds: &[&[u8]] = &[SEED_PICK, match_key.as_ref(), pk.owner.as_ref(), &[pk.bump]];
            CloseEphemeralPermissionCpi {
                payer: rem[i].clone(),
                permissioned_account: rem[i].clone(),
                permission: rem[humans + i].clone(),
                vault: ctx.accounts.ephemeral_vault.to_account_info(),
                magic_program: ctx.accounts.magic_program.to_account_info(),
                permission_program: ctx.accounts.permission_program.to_account_info(),
                authority: rem[i].clone(),
                authority_is_signer: false,
            }
            .invoke_signed(&[seeds])?;
        }
        ctx.accounts.match_acc.exit(&crate::ID)?;
        let mut infos = vec![ctx.accounts.match_acc.to_account_info()];
        for i in 0..humans {
            infos.push(rem[i].clone());
        }
        MagicIntentBundleBuilder::new(
            ctx.accounts.payer.to_account_info(),
            ctx.accounts.magic_context.to_account_info(),
            ctx.accounts.magic_program.to_account_info(),
        )
        .commit_and_undelegate(&infos)
        .build_and_invoke()?;
        Ok(())
    }

    // ---------------------------------------------------------------- base layer (after undelegate)

    /// remaining[0] = players[1] wallet in duel mode.
    pub fn payout<'info>(ctx: Context<'info, Payout<'info>>) -> Result<()> {
        let m = &mut ctx.accounts.match_acc;
        let v = &mut ctx.accounts.vault;
        require!(m.status == ST_FINALIZED, E::NotFinalized);
        require!(!v.paid && !v.refunded, E::AlreadyPaid);
        let house = ctx.accounts.house.key();
        let n = m.n_players as usize;
        let pot = v.stake * n as u64;
        let vi = v.to_account_info();

        // resolve wallet account for each player index
        let mut wallets: Vec<AccountInfo<'info>> = vec![ctx.accounts.p0.to_account_info()];
        if n > 1 {
            if m.players[1] == house {
                wallets.push(ctx.accounts.house.to_account_info());
            } else {
                wallets.push(ctx.remaining_accounts.first().ok_or(E::BadAccounts)?.clone());
            }
        }
        for i in 0..n {
            require_keys_eq!(wallets[i].key(), m.players[i], E::BadAccounts);
        }
        let mask = m.winner_mask;
        if mask.count_ones() == 1 {
            let w = mask.trailing_zeros() as usize;
            if m.players[w] == house {
                move_lamports(&vi, &wallets[w], pot)?;
                ctx.accounts.house.wins += 1;
            } else {
                let rake = pot * RAKE_BPS / 10_000;
                move_lamports(&vi, &ctx.accounts.treasury.to_account_info(), rake)?;
                move_lamports(&vi, &wallets[w], pot - rake)?;
                if m.mode == MODE_HOUSE {
                    ctx.accounts.house.losses += 1;
                }
            }
        } else {
            for i in 0..n {
                move_lamports(&vi, &wallets[i], v.stake)?;
            }
        }
        v.paid = true;
        m.status = ST_PAID;
        emit!(Paid { id: m.id, winner_mask: mask, amount: pot });
        Ok(())
    }

    /// Escape hatch: never touches Match. remaining[0] = players[1] wallet in duel mode.
    pub fn refund<'info>(ctx: Context<'info, Refund<'info>>) -> Result<()> {
        let v = &mut ctx.accounts.vault;
        require!(!v.paid && !v.refunded, E::AlreadyPaid);
        require!(now()? >= v.created_ts + REFUND_AFTER_S, E::RefundTooEarly);
        let house = ctx.accounts.house.key();
        let vi = v.to_account_info();
        let n = v.n as usize;
        let mut wallets: Vec<AccountInfo<'info>> = vec![ctx.accounts.p0.to_account_info()];
        if n > 1 {
            if v.players[1] == house {
                wallets.push(ctx.accounts.house.to_account_info());
            } else {
                wallets.push(ctx.remaining_accounts.first().ok_or(E::BadAccounts)?.clone());
            }
        }
        for i in 0..n {
            require_keys_eq!(wallets[i].key(), v.players[i], E::BadAccounts);
            move_lamports(&vi, &wallets[i], v.stake)?;
        }
        v.refunded = true;
        Ok(())
    }
}

fn check_feeds(feeds: &[AccountInfo], board: &[u8; 8]) -> Result<()> {
    require!(feeds.len() == BOARD_SIZE, E::BadAccounts);
    for i in 0..BOARD_SIZE {
        require_keys_eq!(feeds[i].key(), POOL_FEEDS[board[i] as usize], E::WrongFeed);
    }
    Ok(())
}

// -------------------------------------------------------------------- account contexts

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,
    #[account(init, payer = admin, space = 8 + Config::INIT_SPACE, seeds = [SEED_CONFIG], bump)]
    pub config: Account<'info, Config>,
    #[account(init, payer = admin, space = 8 + House::INIT_SPACE, seeds = [SEED_HOUSE], bump)]
    pub house: Account<'info, House>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct AdminOnly<'info> {
    pub admin: Signer<'info>,
    #[account(mut, has_one = admin, seeds = [SEED_CONFIG], bump = config.bump)]
    pub config: Account<'info, Config>,
}

#[vrf]
#[derive(Accounts)]
#[instruction(id: u64)]
pub struct CreateMatch<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,
    #[account(seeds = [SEED_CONFIG], bump = config.bump)]
    pub config: Account<'info, Config>,
    #[account(mut, seeds = [SEED_HOUSE], bump = house.bump)]
    pub house: Account<'info, House>,
    #[account(init, payer = creator, space = 8 + Match::INIT_SPACE, seeds = [SEED_MATCH, &id.to_le_bytes()], bump)]
    pub match_acc: Account<'info, Match>,
    #[account(init, payer = creator, space = 8 + Vault::INIT_SPACE, seeds = [SEED_VAULT, match_acc.key().as_ref()], bump)]
    pub vault: Account<'info, Vault>,
    #[account(init, payer = creator, space = 8 + Pick::INIT_SPACE, seeds = [SEED_PICK, match_acc.key().as_ref(), creator.key().as_ref()], bump)]
    pub pick: Account<'info, Pick>,
    /// CHECK: VRF oracle queue
    #[account(mut, address = DEFAULT_QUEUE)]
    pub oracle_queue: UncheckedAccount<'info>,
    pub system_program: Program<'info, System>,
}

#[vrf_callback]
#[derive(Accounts)]
pub struct CallbackDeal<'info> {
    #[account(mut)]
    pub match_acc: Account<'info, Match>,
    #[account(mut, seeds = [SEED_VAULT, match_acc.key().as_ref()], bump = vault.bump)]
    pub vault: Account<'info, Vault>,
    #[account(mut, seeds = [SEED_HOUSE], bump = house.bump)]
    pub house: Account<'info, House>,
}

#[derive(Accounts)]
pub struct JoinMatch<'info> {
    #[account(mut)]
    pub joiner: Signer<'info>,
    #[account(mut)]
    pub match_acc: Account<'info, Match>,
    #[account(mut, seeds = [SEED_VAULT, match_acc.key().as_ref()], bump = vault.bump)]
    pub vault: Account<'info, Vault>,
    #[account(init, payer = joiner, space = 8 + Pick::INIT_SPACE, seeds = [SEED_PICK, match_acc.key().as_ref(), joiner.key().as_ref()], bump)]
    pub pick: Account<'info, Pick>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct CancelOpen<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,
    #[account(mut)]
    pub match_acc: Account<'info, Match>,
    #[account(mut, seeds = [SEED_VAULT, match_acc.key().as_ref()], bump = vault.bump)]
    pub vault: Account<'info, Vault>,
}

#[delegate]
#[derive(Accounts)]
#[instruction(id: u64)]
pub struct DelegateMatch<'info> {
    pub payer: Signer<'info>,
    /// CHECK: validator to delegate to
    pub validator: Option<UncheckedAccount<'info>>,
    /// CHECK: the match PDA
    #[account(mut, del, seeds = [SEED_MATCH, &id.to_le_bytes()], bump)]
    pub match_acc: UncheckedAccount<'info>,
}

#[delegate]
#[derive(Accounts)]
#[instruction(match_key: Pubkey, owner: Pubkey)]
pub struct DelegatePick<'info> {
    pub payer: Signer<'info>,
    /// CHECK: validator to delegate to
    pub validator: Option<UncheckedAccount<'info>>,
    /// CHECK: the pick PDA
    #[account(mut, del, seeds = [SEED_PICK, match_key.as_ref(), owner.as_ref()], bump)]
    pub pick: UncheckedAccount<'info>,
}

#[derive(Accounts)]
pub struct BeginDraft<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut)]
    pub match_acc: Account<'info, Match>,
    /// CHECK: crank PDA, created by hydra
    #[account(mut)]
    pub crank: UncheckedAccount<'info>,
    /// CHECK: permission program
    #[account(address = PERMISSION_PROGRAM_ID)]
    pub permission_program: UncheckedAccount<'info>,
    /// CHECK: ephemeral vault
    #[account(mut, address = EPHEMERAL_VAULT_ID)]
    pub ephemeral_vault: UncheckedAccount<'info>,
    /// CHECK: magic program
    #[account(address = MAGIC_PROGRAM_ID)]
    pub magic_program: UncheckedAccount<'info>,
    /// CHECK: hydra ephemeral program
    #[account(address = hydra_api::ephemeral::ID)]
    pub hydra_program: UncheckedAccount<'info>,
}

#[derive(Accounts)]
pub struct SubmitPicks<'info> {
    pub owner: Signer<'info>,
    #[account(mut)]
    pub match_acc: Account<'info, Match>,
    #[account(mut, has_one = owner, constraint = pick.match_key == match_acc.key() @ E::NotPlayer)]
    pub pick: Account<'info, Pick>,
}

#[derive(Accounts)]
pub struct Tick<'info> {
    #[account(mut)]
    pub match_acc: Account<'info, Match>,
    /// CHECK: permission program
    #[account(address = PERMISSION_PROGRAM_ID)]
    pub permission_program: UncheckedAccount<'info>,
    /// CHECK: magic program
    #[account(address = MAGIC_PROGRAM_ID)]
    pub magic_program: UncheckedAccount<'info>,
    /// CHECK: ephemeral vault
    #[account(mut, address = EPHEMERAL_VAULT_ID)]
    pub ephemeral_vault: UncheckedAccount<'info>,
}

#[derive(Accounts)]
pub struct PlayMove<'info> {
    pub owner: Signer<'info>,
    pub match_acc: Account<'info, Match>,
    #[account(mut, has_one = owner, constraint = pick.match_key == match_acc.key() @ E::NotPlayer)]
    pub pick: Account<'info, Pick>,
    /// CHECK: oracle feed of the leg's current asset (verified in handler)
    pub feed_cur: UncheckedAccount<'info>,
    /// CHECK: oracle feed of the swap target (same as feed_cur when unused)
    pub feed_new: UncheckedAccount<'info>,
}

#[commit]
#[derive(Accounts)]
pub struct Finalize<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut)]
    pub match_acc: Account<'info, Match>,
    /// CHECK: permission program
    #[account(address = PERMISSION_PROGRAM_ID)]
    pub permission_program: UncheckedAccount<'info>,
    /// CHECK: ephemeral vault
    #[account(mut, address = EPHEMERAL_VAULT_ID)]
    pub ephemeral_vault: UncheckedAccount<'info>,
}

#[derive(Accounts)]
pub struct Payout<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut)]
    pub match_acc: Account<'info, Match>,
    #[account(mut, seeds = [SEED_VAULT, match_acc.key().as_ref()], bump = vault.bump)]
    pub vault: Account<'info, Vault>,
    #[account(seeds = [SEED_CONFIG], bump = config.bump)]
    pub config: Account<'info, Config>,
    /// CHECK: must equal config.treasury
    #[account(mut, address = config.treasury)]
    pub treasury: UncheckedAccount<'info>,
    #[account(mut, seeds = [SEED_HOUSE], bump = house.bump)]
    pub house: Account<'info, House>,
    /// CHECK: players[0] wallet, verified in handler
    #[account(mut)]
    pub p0: UncheckedAccount<'info>,
}

#[derive(Accounts)]
pub struct Refund<'info> {
    pub payer: Signer<'info>,
    #[account(mut)]
    pub vault: Account<'info, Vault>,
    #[account(mut, seeds = [SEED_HOUSE], bump = house.bump)]
    pub house: Account<'info, House>,
    /// CHECK: players[0] wallet, verified in handler
    #[account(mut)]
    pub p0: UncheckedAccount<'info>,
}

// helper so BeginDraft/Tick/Finalize can read the House key without an extra account
impl<'info> BeginDraft<'info> {
    pub fn house_key(&self) -> Pubkey {
        Pubkey::find_program_address(&[SEED_HOUSE], &crate::ID).0
    }
}
impl<'info> Tick<'info> {
    pub fn house_key(&self) -> Pubkey {
        Pubkey::find_program_address(&[SEED_HOUSE], &crate::ID).0
    }
}
impl<'info> Finalize<'info> {
    pub fn house_key(&self) -> Pubkey {
        Pubkey::find_program_address(&[SEED_HOUSE], &crate::ID).0
    }
}

// silence unused warnings for imports kept for later stages
#[allow(dead_code)]
fn _unused() {
    let _ = (PERMISSION_SEED, ephemeral_rent as fn(u32) -> u64);
}

