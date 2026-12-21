export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"
solana -u devnet program dump 4LFeZaPt9HTiMHTCmbwE9D1K6RmuTP32Bsr4Cx6um44f /tmp/pmc.so 2>&1 | tail -1; od -A d -t x1 -j 48 -N 4 /tmp/pmc.so | head -1
solana -u devnet program show 4LFeZaPt9HTiMHTCmbwE9D1K6RmuTP32Bsr4Cx6um44f | grep -i slot
solana -u devnet feature status 2>/dev/null | grep -i -E 'sbpf|elf' | head -12
