use anchor_lang::prelude::*;

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Default, InitSpace, Debug, PartialEq)]
pub struct Leg {
    pub slot: u8,
    pub dir: i8,
    pub lev: u8,
    /// bit0 cashed, bit1 dead
    pub flags: u8,
    pub base_px: i64,
    pub base_val: i64,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Default)]
pub struct LegInput {
    pub slot: u8,
    pub dir: i8,
    pub lev: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Config {
    pub admin: Pubkey,
    pub treasury: Pubkey,
    pub paused: bool,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct House {
    pub bump: u8,
    pub matches: u64,
    pub wins: u64,
    pub losses: u64,
}

#[account]
#[derive(InitSpace)]
pub struct Match {
    pub id: u64,
    pub creator: Pubkey,
    pub mode: u8,
    pub status: u8,
    pub stake: u64,
    pub n_players: u8,
    pub players: [Pubkey; 4],
    pub board_ready: bool,
    pub board: [u8; 8],
    pub vrf_seed: [u8; 32],
    pub created_ts: i64,
    pub draft_start_ts: i64,
    pub draft_end_ts: i64,
    pub end_ts: i64,
    pub settled_ts: i64,
    pub submitted_mask: u8,
    pub entry_px: [i64; 8],
    pub exit_px: [i64; 8],
    pub house_persona: u8,
    pub house_legs: [Leg; 3],
    pub scores: [i64; 4],
    pub winner_mask: u8,
    pub crank: Pubkey,
    pub bump: u8,
}

impl Match {
    /// Number of players that have a Pick account (the House has none).
    pub fn humans(&self, house: &Pubkey) -> usize {
        (0..self.n_players as usize).filter(|i| self.players[*i] != *house).count()
    }
}

#[account]
#[derive(InitSpace)]
pub struct Vault {
    pub match_key: Pubkey,
    pub stake: u64,
    pub players: [Pubkey; 4],
    pub n: u8,
    pub paid: bool,
    pub refunded: bool,
    pub created_ts: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Pick {
    pub match_key: Pubkey,
    pub owner: Pubkey,
    pub legs: [Leg; 3],
    pub submitted: bool,
    pub moves_used: u8,
    pub boosts_used: u8,
    pub last_move_ts: i64,
    pub fees_paid: i64,
    pub bump: u8,
}
