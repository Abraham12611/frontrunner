use anchor_lang::prelude::*;

pub const SEED_CONFIG: &[u8] = b"config";
pub const SEED_HOUSE: &[u8] = b"house";
pub const SEED_MATCH: &[u8] = b"match";
pub const SEED_VAULT: &[u8] = b"vault";
pub const SEED_PICK: &[u8] = b"pick";

pub const POOL_SIZE: usize = 16;
pub const BOARD_SIZE: usize = 8;
pub const LEGS: usize = 3;
pub const MAX_PLAYERS: usize = 4;
pub const DRAFT_SECS: i64 = 30;
pub const LIVE_SECS: i64 = 300;
pub const LEV_MIN: u8 = 1;
pub const LEV_MAX: u8 = 50;
pub const LEV_BUDGET: u32 = 75;
pub const LEG_START_PTS: i64 = 10_000;
pub const MOVE_FEE_PTS: i64 = 25;
pub const MOVE_COOLDOWN_S: i64 = 3;
pub const MAX_MOVES: u8 = 12;
pub const MAX_BOOSTS: u8 = 1;
pub const MOVES_CLOSE_S: i64 = 3;
pub const PRICE_MAX_AGE_S: i64 = 30;
pub const RAKE_BPS: u64 = 200;
pub const REFUND_AFTER_S: i64 = 7_200;
pub const STAKES: [u64; 2] = [10_000_000, 50_000_000];

/// Lamports pre-funded for ephemeral rent (tune after spikes S1/S3).
pub const RENT_MATCH: u64 = 2_000_000;
pub const RENT_PICK: u64 = 1_000_000;

/// Measured on devnet-tee 2026-12-21: ~100 slots/s.
pub const TEE_SLOTS_PER_SEC: u64 = 100;
pub const TICK_INTERVAL_SLOTS: u64 = 50;
pub const TICK_COUNT: u64 = 800;

pub const ORACLE_PROGRAM: Pubkey = pubkey!("PriCems5tHihc6UDXDjzjeawomAwBduWMGAi8ZUjppd");
pub const TEE_VALIDATOR: Pubkey = pubkey!("MTEWGuqxUpYZGFJQcp8tLN7x5v9BSeoFHYWQQ3n3xzo");

// Match status
pub const ST_OPEN: u8 = 0;
pub const ST_READY: u8 = 1;
pub const ST_DRAFTING: u8 = 2;
pub const ST_LIVE: u8 = 3;
pub const ST_SETTLED: u8 = 4;
pub const ST_FINALIZED: u8 = 5;
pub const ST_PAID: u8 = 6;
pub const ST_CANCELLED: u8 = 7;
pub const ST_REFUNDED: u8 = 8;

pub const MODE_HOUSE: u8 = 0;
pub const MODE_DUEL: u8 = 1;

// Leg flags
pub const F_CASHED: u8 = 1;
pub const F_DEAD: u8 = 2;

// Move kinds
pub const MV_CASH: u8 = 0;
pub const MV_FLIP: u8 = 1;
pub const MV_BOOST: u8 = 2;
pub const MV_SWAP: u8 = 3;
