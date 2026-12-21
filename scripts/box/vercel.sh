set -e
chmod 600 ~/keys/*
cd /workspaces/frontrunner/web
chmod 600 ~/.local/share/com.vercel.cli/auth.json; npx -y vercel@latest whoami 2>&1 | tail -1
npm ci --no-audit --no-fund 2>&1 | tail -1
npx -y vercel@latest link --yes --project frontrunner-blitz 2>&1 | tail -2
for e in production preview; do npx -y vercel@latest env rm FRONTRUNNER_FAUCET_KEYPAIR $e --yes >/dev/null 2>&1 || true; tr -d '\n' < ~/keys/faucet.json | npx -y vercel@latest env add FRONTRUNNER_FAUCET_KEYPAIR $e --sensitive 2>&1 | tail -1; done
npx -y vercel@latest deploy --prod --yes 2>&1 | tail -4
