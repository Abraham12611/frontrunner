U=https://frontrunner-blitz.vercel.app
for p in / /play /how /match/17978442227370 /art/logo-mark.webp /sfx/win.wav /announcer/welcome.mp3 /favicon.png; do echo "$p $(curl -s -o /dev/null -w '%{http_code} %{size_download}' $U$p)"; done
W=$(solana-keygen new --no-bip39-passphrase -s -o /tmp/w.json --force >/dev/null 2>&1; solana-keygen pubkey /tmp/w.json)
curl -s -X POST -H 'content-type: application/json' -d "{\"wallet\":\"$W\"}" $U/api/faucet; echo
