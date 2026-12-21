import Link from "next/link";
import { Footer } from "@/components/Footer";
import proof from "@/game/data/proof.json";

const ex = (sig: string, tee = false) =>
  tee ? `https://explorer.solana.com/tx/${sig}?cluster=custom&customUrl=${encodeURIComponent("https://devnet-tee.magicblock.app")}` : `https://explorer.solana.com/tx/${sig}?cluster=devnet`;

const ROWS = [
  { icon: "/art/cards.webp", k: "VRF", title: "The board is dealt by MagicBlock VRF", body: "create_match requests randomness on Solana. The VRF program calls back callback_deal, which shuffles the 16-token pool and deals 8 (at least 3 majors and 3 memes). The callback is gated by the scoped VRF identity, so nobody else can call it.", tx: "create_match", tee: false, metric: `${proof.vrfMs} ms from request to dealt board` },
  { icon: "/art/padlock.webp", k: "TEE PER", title: "Picks are private until the lock", body: "The Match and each Pick account are delegated to MagicBlock's TEE validator. begin_draft creates an ephemeral permission on each Pick with is_private = true and the owner as the only member. A stranger asking the rollup for that account gets null.", tx: "begin_draft", tee: true, metric: `Stranger read during draft: ${proof.privacy.strangerRead}. After lock: ${proof.privacy.strangerReadAfterLock}` },
  { icon: "/art/crown.webp", k: "Hydra crank", title: "The clock runs itself", body: "begin_draft schedules a Hydra crank that calls tick every 0.5 s. tick is idempotent: at draft end it reads 8 oracle feeds, builds the House legs, flips every Pick public and starts the battle. At the bell it scores everyone and sets the winner.", tx: "begin_draft", tee: true, metric: `Lock done by: ${proof.lockedBy}` },
  { icon: "/art/bolt.webp", k: "Ephemeral Rollup", title: "Moves are free and instant", body: "submit_picks and play_move are ordinary transactions on the rollup: no fee, no popup with the burner wallet. The in-game fee is 25 points, never SOL. On L1 the same move costs a fee and waits for a 400 ms block.", tx: "play_move", tee: true, metric: "0 lamports per move" },
  { icon: "/art/coins.webp", k: "Oracle", title: "Prices are read inside the program", body: "The 16 feeds are MagicBlock pricing-oracle accounts (Pyth Lazer) that the rollup updates in place. The program pins each feed address, checks the owner, decodes the price and rejects anything older than 30 s. The client never sends a price.", tx: "play_move", tee: true, metric: "16 feeds, verified live on devnet-tee" },
  { icon: "/art/trophy.webp", k: "Commit + vault", title: "Settled on Solana, paid from a vault", body: "finalize closes the permissions and commits and undelegates the Match and Picks back to Solana. payout then moves the pot from a Vault PDA that never left the base layer. If the rollup ever disappears, refund opens after 2 hours.", tx: "payout", tee: false, metric: "2% rake, ties refund" },
];

export default function How() {
  const txs = proof.txs as Record<string, string>;
  return (
    <main>
      <section className="mx-auto max-w-6xl px-4 pb-6 pt-14">
        <span className="chip text-cyan">Under the hood</span>
        <h1 className="font-display mt-4 text-4xl md:text-6xl">Six pieces of MagicBlock, one fair duel</h1>
        <p className="mt-4 max-w-3xl text-lg text-mist">
          Each row links to a real devnet transaction from our end-to-end test match. Program{" "}
          <a className="font-mono text-cyan underline" href={`https://explorer.solana.com/address/${proof.program}?cluster=devnet`} target="_blank" rel="noreferrer">{proof.program.slice(0, 8)}…</a>
        </p>
      </section>
      <section className="mx-auto max-w-6xl space-y-4 px-4">
        {ROWS.map((r) => (
          <div key={r.title} className="panel grid gap-5 p-6 md:grid-cols-[96px_1fr_260px]">
            <img src={r.icon} alt="" className="h-24 w-24" />
            <div>
              <span className="chip text-volt">{r.k}</span>
              <h2 className="font-display mt-2 text-2xl">{r.title}</h2>
              <p className="mt-2 text-mist">{r.body}</p>
            </div>
            <div className="rounded-2xl bg-black/30 p-4 text-sm">
              <div className="text-xs font-bold uppercase text-mist">Proof</div>
              <div className="mt-1">{r.metric}</div>
              {txs[r.tx] && <a className="mt-2 block break-all font-mono text-xs text-cyan underline" href={ex(txs[r.tx], r.tee)} target="_blank" rel="noreferrer">{r.tx}: {txs[r.tx].slice(0, 20)}…</a>}
            </div>
          </div>
        ))}
      </section>
      <section className="mx-auto max-w-6xl px-4 py-14 text-center">
        <h2 className="font-display text-3xl">Why it could not exist without Ephemeral Rollups</h2>
        <div className="mt-6 grid gap-4 text-left md:grid-cols-3">
          {[
            ["Hidden information", "A blind draft needs state that is on-chain but unreadable. Public Solana accounts are readable by everyone. The TEE rollup gives per-account read permissions."],
            ["Real-time play", "Twelve moves in five minutes against prices that tick every 50 to 200 ms only works with free, millisecond transactions."],
            ["No referee", "The crank, the oracle and VRF replace the server that would otherwise lock picks, fetch prices and pick the board."],
          ].map(([t, b]) => (
            <div key={t} className="panel p-5"><div className="font-display text-lg">{t}</div><p className="mt-1 text-sm text-mist">{b}</p></div>
          ))}
        </div>
        <Link href="/play" className="btn3d mt-10 text-lg">Try it</Link>
      </section>
      <Footer />
    </main>
  );
}
