use anchor_lang::prelude::*;

declare_id!("3hQEkcT2bcmjicgzCjXzgxKQJDHBaR4yb3jjZ6UhMkiv");

#[program]
pub mod frontrunner {
    use super::*;
    pub fn ping(_ctx: Context<Ping>) -> Result<()> { Ok(()) }
}

#[derive(Accounts)]
pub struct Ping<'info> { pub s: Signer<'info> }
