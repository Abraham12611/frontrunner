"use client";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

type Slide = { kicker?: string; title: React.ReactNode; body?: React.ReactNode; img?: string; side?: React.ReactNode; full?: boolean };

const PROGRAM = "3hQEkcT2bcmjicgzCjXzgxKQJDHBaR4yb3jjZ6UhMkiv";

const Stat = ({ n, l }: { n: string; l: string }) => (
  <div className="panel p-5"><div className="font-display text-4xl text-volt">{n}</div><div className="mt-1 text-mist">{l}</div></div>
);
const Pill = ({ c, children }: { c: string; children: React.ReactNode }) => (
  <div className="panel flex items-center gap-4 p-4"><img src={c} alt="" className="h-12 w-12" /><div className="text-lg">{children}</div></div>
);

const SLIDES: Slide[] = [
  {
    full: true, img: "/pitch/cover.webp",
    title: <>Nobody can <span className="text-volt text-glow">frontrun</span> your picks.</>,
    body: <>Frontrunner: five-minute blind trading duels on a MagicBlock Ephemeral Rollup.<div className="mt-6 flex flex-wrap gap-2"><span className="chip text-cyan">MagicBlock Blitz v11</span><span className="chip text-volt">Play the Market</span><span className="chip">Solana devnet</span></div></>,
  },
  {
    kicker: "The problem", img: "/pitch/problem.webp",
    title: <>Trading games break on a public chain</>,
    body: (
      <ul className="space-y-3 text-xl text-mist">
        <li><b className="text-white">Everything is readable.</b> A bot sees your picks and copies or fades them.</li>
        <li><b className="text-white">Every move is taxed.</b> A fee, a wallet popup and a 400 ms block, while prices tick every 50 to 200 ms.</li>
        <li><b className="text-white">Someone runs the clock.</b> A server locks picks and fetches prices, and you have to trust it.</li>
      </ul>
    ),
  },
  {
    kicker: "The game",
    title: <>Draft blind. Battle live. Take the pot.</>,
    img: "/pitch/ui-04-draft.webp",
    body: (
      <div className="grid gap-3 text-lg">
        <Pill c="/art/cards.webp"><b>Deal:</b> VRF deals 8 tokens from 16 (majors and memes)</Pill>
        <Pill c="/art/padlock.webp"><b>Draft, 30 s:</b> 3 legs, long or short, 1 to 50x, budget 75</Pill>
        <Pill c="/art/bolt.webp"><b>Battle, 5 min:</b> 12 free moves: cash out, flip, boost, swap</Pill>
        <Pill c="/art/trophy.webp"><b>Settle:</b> highest portfolio wins 98% of the pot</Pill>
      </div>
    ),
  },
  {
    kicker: "Private Ephemeral Rollup (TEE)", img: "/pitch/privacy.webp",
    title: <>Your picks are sealed until the lock</>,
    body: (
      <div className="space-y-4 text-xl text-mist">
        <p>The match and every pick account are delegated to MagicBlock&apos;s TEE validator. Each pick gets an ephemeral permission with its owner as the only member.</p>
        <div className="panel p-4 font-mono text-base">
          <div>stranger reads pick during draft → <span className="text-volt">null</span></div>
          <div>stranger reads pick after lock → <span className="text-cyan">152 bytes (public)</span></div>
        </div>
        <p>The House&apos;s legs are derived from the VRF seed and the lock slot, so they don&apos;t exist until you have locked.</p>
      </div>
    ),
  },
  {
    kicker: "Ephemeral Rollup", img: "/pitch/ui-10-after-boost.webp",
    title: <>Moves are free and need no popup</>,
    body: (
      <div className="space-y-4 text-xl text-mist">
        <p>Every pick and every move is a real transaction on the rollup. It costs 0 lamports, and the burner key signs it without a wallet prompt.</p>
        <p>The program reads the current oracle price itself for every move. The client can&apos;t send a price.</p>
        <div className="grid grid-cols-2 gap-3"><Stat n="0" l="fees per move" /><Stat n="12" l="moves per match" /></div>
      </div>
    ),
  },
  {
    kicker: "VRF · Hydra crank · Oracle", img: "/art/bg-battle.webp",
    title: <>No referee. The chain runs the match.</>,
    body: (
      <div className="grid gap-3">
        <Pill c="/art/cards.webp"><b>MagicBlock VRF</b> deals the board. The callback is gated by the scoped VRF identity.</Pill>
        <Pill c="/art/crown.webp"><b>Hydra crank</b> calls an idempotent <code>tick</code> every 0.5 s: lock, reveal, liquidate, settle.</Pill>
        <Pill c="/art/coins.webp"><b>Pricing oracle</b>: 16 Pyth Lazer feeds read inside the program, pinned and age-checked.</Pill>
        <Pill c="/art/chest.webp"><b>Vault on Solana</b>: stakes never leave the base layer. Refund path after 2 h.</Pill>
      </div>
    ),
  },
  {
    kicker: "Architecture", full: false,
    title: <>Two layers, one program</>,
    side: <img src="/pitch/architecture.svg" alt="Architecture" className="w-full rounded-2xl" />,
  },
  {
    kicker: "Proof on devnet", img: "/pitch/ui-12-paid.webp",
    title: <>It works end to end, today</>,
    body: (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Stat n="~3 s" l="VRF request to dealt board" />
          <Stat n="on time" l="crank lock and settle" />
          <Stat n="null" l="stranger read during draft" />
          <Stat n="~6 min" l="create to payout" />
        </div>
        <p className="text-mist">Tested with a script, a full UI match vs the House, and a two-browser duel. Program <a className="font-mono text-cyan underline" href={`https://explorer.solana.com/address/${PROGRAM}?cluster=devnet`} target="_blank" rel="noreferrer">{PROGRAM.slice(0, 10)}…</a></p>
      </div>
    ),
  },
  {
    kicker: "Why it needs Ephemeral Rollups", img: "/art/bg-draft.webp",
    title: <>Take away the ER and the game disappears</>,
    body: (
      <div className="grid gap-3 text-lg">
        <div className="panel p-4"><b className="text-volt">Hidden information</b><div className="text-mist">A blind draft needs state that is on-chain but unreadable. Only the TEE rollup gives that.</div></div>
        <div className="panel p-4"><b className="text-volt">Real-time play</b><div className="text-mist">Twelve moves in five minutes against fast prices needs free transactions with no popups.</div></div>
        <div className="panel p-4"><b className="text-volt">No trusted server</b><div className="text-mist">Crank, VRF and the oracle replace the referee.</div></div>
      </div>
    ),
  },
  {
    kicker: "Next", img: "/art/bg-win.webp",
    title: <>Roadmap</>,
    body: (
      <div className="grid gap-3 text-lg">
        <Pill c="/art/crown.webp"><b>Royale:</b> 4 seats, already in the account layout</Pill>
        <Pill c="/art/padlock.webp"><b>Wallets + session keys:</b> Phantom and Solflare, still no popups mid-match</Pill>
        <Pill c="/art/trophy.webp"><b>Seasons:</b> leaderboards, ranked ladders, sponsored pots</Pill>
        <Pill c="/art/rocket.webp"><b>Mainnet:</b> real stakes once the TEE rollup is live on mainnet</Pill>
      </div>
    ),
  },
  {
    full: true, img: "/art/bg-hero.webp",
    title: <>Play a match in 6 minutes</>,
    body: <><div className="font-mono text-2xl text-volt">frontrunner-blitz.vercel.app</div><div className="mt-3 text-mist">github.com/Abraham12611/frontrunner</div><a href="/play" className="btn3d mt-8 text-lg">Deal me in</a></>,
  },
];

export default function Pitch() {
  const [i, setI] = useState(0);
  const go = useCallback((d: number) => setI((x) => Math.max(0, Math.min(SLIDES.length - 1, x + d))), []);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (["ArrowRight", "PageDown", " "].includes(e.key)) { e.preventDefault(); go(1); }
      if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); go(-1); }
      if (e.key === "f") document.documentElement.requestFullscreen?.();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [go]);
  const s = SLIDES[i];
  return (
    <main className="fixed inset-0 z-50 overflow-hidden bg-ink">
      <AnimatePresence mode="wait">
        <motion.section key={i} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.35 }} className="absolute inset-0">
          {s.full ? (
            <>
              <img src={s.img} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/75 to-transparent" />
              <div className="relative flex h-full max-w-3xl flex-col justify-center px-[6vw]">
                <div className="mb-6 flex items-center gap-3"><img src="/art/logo-mark.webp" className="h-14 w-14" alt="" /><span className="font-display text-2xl">FRONT<span className="text-volt">RUNNER</span></span></div>
                <h1 className="font-display text-6xl leading-[1.05] md:text-7xl">{s.title}</h1>
                <div className="mt-6 text-2xl text-mist">{s.body}</div>
              </div>
            </>
          ) : s.side ? (
            <div className="relative flex h-full flex-col justify-center px-[5vw] py-[5vh]">
              {s.kicker && <span className="chip self-start text-cyan">{s.kicker}</span>}
              <h2 className="font-display mt-3 text-5xl">{s.title}</h2>
              <div className="mx-auto mt-6 w-full max-w-6xl">{s.side}</div>
            </div>
          ) : (
            <>
              {s.img && <img src={s.img} alt="" className="absolute inset-0 h-full w-full object-cover opacity-15 blur-sm" />}
              <div className="relative grid h-full items-center gap-10 px-[5vw] py-[6vh] md:grid-cols-2">
                <div>
                  {s.kicker && <span className="chip text-cyan">{s.kicker}</span>}
                  <h2 className="font-display mt-4 text-5xl leading-tight">{s.title}</h2>
                  <div className="mt-6">{s.body}</div>
                </div>
                <div className={s.side ? "md:col-span-1" : ""}>
                  {s.side ?? (s.img && <img src={s.img} alt="" className="w-full rounded-3xl border border-white/10 shadow-[0_30px_80px_-20px_rgba(0,0,0,.8)]" />)}
                </div>
              </div>
            </>
          )}
        </motion.section>
      </AnimatePresence>
      <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-3">
        <button className="btn3d ghost sm" onClick={() => go(-1)} aria-label="Previous slide">←</button>
        <div className="flex gap-1.5">{SLIDES.map((_, k) => <button key={k} onClick={() => setI(k)} aria-label={`Slide ${k + 1}`} className={`h-2 rounded-full transition-all ${k === i ? "w-6 bg-volt" : "w-2 bg-white/30"}`} />)}</div>
        <button className="btn3d ghost sm" onClick={() => go(1)} aria-label="Next slide">→</button>
      </div>
      <div className="absolute bottom-6 right-6 font-mono text-sm text-mist">{i + 1} / {SLIDES.length}</div>
    </main>
  );
}
