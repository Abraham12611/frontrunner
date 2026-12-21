use anchor_lang::prelude::*;

#[error_code]
pub enum E {
    Paused,
    BadStake,
    BadMode,
    WrongStatus,
    NotPlayer,
    AlreadyJoined,
    BoardNotReady,
    TooEarly,
    TooLate,
    BadLeg,
    OverBudget,
    Cooldown,
    NoMovesLeft,
    BoostUsed,
    LegFrozen,
    WrongFeed,
    BadFeed,
    BadPrice,
    StalePrice,
    NotFinalized,
    AlreadyPaid,
    RefundTooEarly,
    HouseUnderfunded,
    BadAccounts,
}
