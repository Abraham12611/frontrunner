# Environments, config and wallets

## Network

Everything runs on **devnet**. The rollup is the **TEE devnet** validator. There is no local validator workflow (the local PER emulation needs extra binaries we will not build tonight).

| Constant | Value |
|---|---|
| Base RPC | `https://api.devnet.solana.com` (fallback: a free Helius devnet URL) |
| TEE RPC / WS | `https://devnet-tee.magicblock.app` / `wss://devnet-tee.magicblock.app` |
| TEE validator | `MTEWGuqxUpYZGFJQcp8tLN7x5v9BSeoFHYWQQ3n3xzo` |
| Delegation program | `DELeGGvXpWV2fqJUhqcF5ZSYMS4JTLjteaAMARRSaeSh` |
| Permission program | `ACLseoPoyC3cBqoUtkbjZ4aDrkurZW86v19pXz2XQnp1` |
| Oracle program | `PriCems5tHihc6UDXDjzjeawomAwBduWMGAi8ZUjppd` |
| VRF program | `Vrf1RNUjXmQGjmQrQLvJHs9SNkvDJEsRVFPkfSQUwGz` |
| VRF queue (base) | `Cuj97ggrhhidhbu39TijNVqE74xvKJ69gDervRUXAxGh` |
| Program id | **new**, generated in P0.4 (`keys/frontrunner-program.json`) |

## Wallets (all new; none shared with Monvex or Averon)

| Wallet | File | Purpose | Funding need |
|---|---|---|---|
| `frontrunner-deployer` | `keys/frontrunner-deployer.json` | Pays for deploys, upgrade authority, funds the others | **~6.5 SOL** (first deploy about 3 to 4 SOL at `--max-len` 1.25x plus a temporary buffer of similar size that is refunded; each upgrade needs a temporary buffer again) |
| `House` PDA | derived | Bankroll for House stakes | **2 SOL** (about 150 House matches at 0.01 plus the 0.05 option) |
| `frontrunner-faucet` | `keys/frontrunner-faucet.json` | Drips 0.2 SOL to burners; the only key on Vercel | **1.5 SOL** (7 drips) per refill. Refill from the deployer as needed |
| `frontrunner-test` | `keys/frontrunner-test.json` | Soak tests and e2e (acts as a "player") | 1 SOL |
| Treasury | the deployer by default | Receives the 2% rake | none |

**Total ask from the human: about 10 SOL on devnet, sent to the deployer.** The agent distributes. If the human can send only 5 SOL, deploy with a smaller binary and cut the faucet to 0.1 SOL per drip.

Creation (on the Codespace; a copy is pulled to the laptop and to a password manager):

```bash
mkdir -p /workspaces/frontrunner/keys
for w in program deployer faucet test; do
  solana-keygen new --no-bip39-passphrase -s -o keys/frontrunner-$w.json
done
solana-keygen pubkey keys/frontrunner-deployer.json
```
Never set these as the Codespace's default `solana config` keypair (that is Monvex's). Always pass `--keypair`.

## Env vars (Vercel project `frontrunner`, plus `web/.env.local`)

| Var | Public | Value |
|---|---|---|
| `NEXT_PUBLIC_BASE_RPC` | yes | devnet RPC |
| `NEXT_PUBLIC_TEE_URL` | yes | `https://devnet-tee.magicblock.app` |
| `NEXT_PUBLIC_PROGRAM_ID` | yes | from P0.4 |
| `FRONTRUNNER_FAUCET_KEYPAIR` | **no (sensitive)** | JSON array of the faucet wallet |
| `FAUCET_DAILY_CAP_SOL` | no | e.g. 4 |

## Cost watch

- Program deploy rent is per byte (`(size + 128) × 6,960` lamports), so size matters. Check `ls -l target/deploy/frontrunner.so` after every build.
- Rollup rent budgets are tiny (about 32 lamports per byte) but must be pre-funded on the PDAs.
- Each match costs the creator `stake + ~0.002 SOL` of rent budget (recoverable in `close_match`).
- 150 soak matches at 0.01 SOL stake recycle through the House (net zero over a fair run), plus about 0.3 SOL of unrecoverable rent and fees.
