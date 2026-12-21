//! Pure game logic: no accounts, unit-testable with `cargo test`.
use crate::consts::*;
use crate::state::Leg;
use sha2::{Digest, Sha256};

pub fn sha(parts: &[&[u8]]) -> [u8; 32] {
    let mut h = Sha256::new();
    for p in parts {
        h.update(p);
    }
    h.finalize().into()
}

/// Decode (price, publish_time) from raw oracle account data.
pub fn decode_feed(d: &[u8]) -> Option<(i64, i64)> {
    if d.len() < 101 {
        return None;
    }
    let price = i64::from_le_bytes(d[73..81].try_into().ok()?);
    let publish_time = i64::from_le_bytes(d[93..101].try_into().ok()?);
    Some((price, publish_time))
}

/// Leg value in points at price `px`. Raw prices of the same feed only.
pub fn leg_value(l: &Leg, px: i64) -> i64 {
    if l.flags & (F_CASHED | F_DEAD) != 0 || l.base_px <= 0 {
        return l.base_val;
    }
    let delta = px as i128 - l.base_px as i128;
    let v = l.base_val as i128
        + (l.base_val as i128 * l.dir as i128 * l.lev as i128 * delta) / l.base_px as i128;
    if v < 0 {
        0
    } else {
        v.min(i64::MAX as i128) as i64
    }
}

pub fn portfolio(legs: &[Leg; 3], px_by_slot: &[i64; 8], fees: i64) -> i64 {
    let mut t: i64 = 0;
    for l in legs.iter() {
        t += leg_value(l, px_by_slot[(l.slot as usize) & 7]);
    }
    t - fees
}

fn count_classes(a: &[u8; 16]) -> (usize, usize) {
    let majors = a[..8].iter().filter(|x| **x < 8).count();
    (majors, 8 - majors)
}

/// Fisher-Yates over 0..16 driven by the randomness; at least 3 majors and 3 memes on the board.
pub fn deal_board(r: &[u8; 32]) -> [u8; 8] {
    for attempt in 0u8..16 {
        let h = if attempt == 0 { *r } else { sha(&[r, &[attempt]]) };
        let mut a: [u8; 16] = core::array::from_fn(|i| i as u8);
        for i in (1..16usize).rev() {
            let x = ((h[i] as usize) << 8) | h[(i + 16) % 32] as usize;
            let j = x % (i + 1);
            a.swap(i, j);
        }
        let (maj, mem) = count_classes(&a);
        if maj >= 3 && mem >= 3 {
            let mut b = [0u8; 8];
            b.copy_from_slice(&a[..8]);
            return b;
        }
    }
    [0, 8, 1, 9, 2, 10, 3, 11]
}

fn mk(slot: u8, dir: i8, lev: u8) -> Leg {
    Leg { slot, dir, lev, flags: 0, base_px: 0, base_val: LEG_START_PTS }
}

fn cands(board: &[u8; 8], memes: bool) -> Vec<u8> {
    let v: Vec<u8> = (0..8u8).filter(|s| (board[*s as usize] >= 8) == memes).collect();
    if v.is_empty() {
        (0..8u8).collect()
    } else {
        v
    }
}

fn pickc(c: &[u8], b: u8) -> u8 {
    c[(b as usize) % c.len()]
}

fn dir_of(b: u8) -> i8 {
    if b & 1 == 0 {
        1
    } else {
        -1
    }
}

/// Persona 0 Degen Dave, 1 Whale Wendy, 2 Sniper, 3 Hedger. Same generator for House and autopick.
pub fn gen_legs(seed: &[u8; 32], board: &[u8; 8]) -> (u8, [Leg; 3]) {
    let persona = seed[0] % 4;
    let memes = cands(board, true);
    let majors = cands(board, false);
    let all: Vec<u8> = (0..8u8).collect();
    let legs = match persona {
        0 => [
            mk(pickc(&memes, seed[1]), dir_of(seed[4]), 25),
            mk(pickc(&memes, seed[2]), dir_of(seed[5]), 25),
            mk(pickc(&memes, seed[3]), dir_of(seed[6]), 25),
        ],
        1 => [
            mk(pickc(&majors, seed[1]), if seed[4] % 4 == 0 { -1 } else { 1 }, 10),
            mk(pickc(&majors, seed[2]), if seed[5] % 4 == 0 { -1 } else { 1 }, 10),
            mk(pickc(&majors, seed[3]), if seed[6] % 4 == 0 { -1 } else { 1 }, 5),
        ],
        2 => [
            mk(pickc(&all, seed[1]), dir_of(seed[4]), 50),
            mk(pickc(&all, seed[2]), dir_of(seed[5]), 12),
            mk(pickc(&all, seed[3]), dir_of(seed[6]), 12),
        ],
        _ => {
            let c = if seed[7] & 1 == 0 { &memes } else { &majors };
            [
                mk(pickc(c, seed[1]), 1, 20),
                mk(pickc(c, seed[2]), -1, 20),
                mk(pickc(&all, seed[3]), dir_of(seed[4]), 15),
            ]
        }
    };
    (persona, legs)
}

/// Validate a player's draft legs: returns false when illegal.
pub fn legs_valid(inp: &[(u8, i8, u8); 3]) -> bool {
    let mut sum = 0u32;
    for (slot, dir, lev) in inp.iter() {
        if *slot >= BOARD_SIZE as u8 || (*dir != 1 && *dir != -1) || *lev < LEV_MIN || *lev > LEV_MAX {
            return false;
        }
        sum += *lev as u32;
    }
    sum <= LEV_BUDGET
}

/// Winner bitmask over the first `n` scores: all indexes sharing the max.
pub fn winner_mask(scores: &[i64; 4], n: usize) -> u8 {
    let mx = scores[..n].iter().copied().max().unwrap_or(0);
    let mut m = 0u8;
    for (i, s) in scores[..n].iter().enumerate() {
        if *s == mx {
            m |= 1 << i;
        }
    }
    m
}

#[cfg(test)]
mod tests {
    use super::*;

    fn leg(dir: i8, lev: u8, base_px: i64) -> Leg {
        Leg { slot: 0, dir, lev, flags: 0, base_px, base_val: 10_000 }
    }

    #[test]
    fn worked_example() {
        // BONK long 25x +0.40%, PEPE short 25x -0.20%, SOL long 10x -0.10%
        let a = leg_value(&leg(1, 25, 1_000_000), 1_004_000);
        let b = leg_value(&leg(-1, 25, 1_000_000), 998_000);
        let c = leg_value(&leg(1, 10, 1_000_000), 999_000);
        assert_eq!((a, b, c), (11_000, 10_500, 9_900));
        assert_eq!(a + b + c, 31_400);
    }

    #[test]
    fn liquidation_floor() {
        assert_eq!(leg_value(&leg(1, 50, 1_000_000), 970_000), 0);
        assert_eq!(leg_value(&leg(-1, 10, 1_000_000), 1_200_000), 0);
    }

    #[test]
    fn frozen_legs() {
        let mut l = leg(1, 10, 1_000);
        l.flags = F_CASHED;
        l.base_val = 12_345;
        assert_eq!(leg_value(&l, 5_000), 12_345);
    }

    #[test]
    fn board_rules() {
        for i in 0..200u32 {
            let mut r = [0u8; 32];
            let h = sha(&[&i.to_le_bytes()]);
            r.copy_from_slice(&h);
            let b = deal_board(&r);
            let maj = b.iter().filter(|x| **x < 8).count();
            assert!(maj >= 3 && 8 - maj >= 3);
            let mut s = b.to_vec();
            s.sort();
            s.dedup();
            assert_eq!(s.len(), 8);
        }
    }

    #[test]
    fn personas_within_budget() {
        for i in 0..400u32 {
            let seed = sha(&[&i.to_le_bytes()]);
            let board = deal_board(&sha(&[b"b", &i.to_le_bytes()]));
            let (_, legs) = gen_legs(&seed, &board);
            let inp = [
                (legs[0].slot, legs[0].dir, legs[0].lev),
                (legs[1].slot, legs[1].dir, legs[1].lev),
                (legs[2].slot, legs[2].dir, legs[2].lev),
            ];
            assert!(legs_valid(&inp));
        }
    }

    #[test]
    fn winners() {
        assert_eq!(winner_mask(&[5, 7, 0, 0], 2), 0b10);
        assert_eq!(winner_mask(&[7, 7, 0, 0], 2), 0b11);
    }

    #[test]
    fn feed_decode() {
        let mut d = vec![0u8; 120];
        d[73..81].copy_from_slice(&1234i64.to_le_bytes());
        d[93..101].copy_from_slice(&99i64.to_le_bytes());
        assert_eq!(decode_feed(&d), Some((1234, 99)));
        assert_eq!(decode_feed(&d[..50]), None);
    }
}
