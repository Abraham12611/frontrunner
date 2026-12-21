export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.cargo/bin:$HOME/.avm/bin:$PATH"
source $HOME/.cargo/env 2>/dev/null
cargo test -p frontrunner --lib 2>&1 | tail -20
anchor build 2>&1 | tail -30
ls -la target/deploy target/idl 2>&1; echo BUILD_END
