export function Footer() {
  return (
    <footer className="mt-10 border-t border-white/5 py-10">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-sm text-mist">
        <div>
          Built for MagicBlock Solana Blitz v11. Runs on a MagicBlock TEE Ephemeral Rollup on Solana devnet. Test SOL only, no real money.
        </div>
        <div className="flex gap-4">
          <a className="hover:text-white" href="https://github.com/Abraham12611/frontrunner" target="_blank" rel="noreferrer">GitHub</a>
          <a className="hover:text-white" href="/how">How it works</a>
          <a className="hover:text-white" href="https://docs.magicblock.gg" target="_blank" rel="noreferrer">MagicBlock docs</a>
        </div>
      </div>
    </footer>
  );
}
