import Link from "next/link";
import { Footer } from "@/components/Footer";

const COINS = ["sol", "bonk", "btc", "pepe", "eth", "wif", "jup", "doge"];

const STACK = [
  { icon: "/art/padlock.webp", title: "Private picks", tag: "TEE Private Ephemeral Rollup", body: "Your three bets live in an account only you can read. The opponent, the explorer and the RPC all get null until the crank flips it public at lock." },
  { icon: "/art/bolt.webp", title: "Free, instant moves", tag: "Ephemeral Rollup", body: "Cash out, flip, boost or swap a leg mid-match. No wallet popup, no fee, confirmed in milliseconds. On L1 each move would cost a fee and a 400 ms block." },
  { icon: "/art/cards.webp", title: "A board nobody chose", tag: "MagicBlock VRF", body: "Eight tokens are dealt from a pool of sixteen by verifiable randomness, so nobody can rig the board toward the coin they already hold." },
  { icon: "/art/crown.webp", title: "A clock that runs itself", tag: "Hydra crank", body: "A scheduled crank locks picks, stamps entry prices and settles the match on time. No server, no keeper, no trusted referee." },
  { icon: "/art/coins.webp", title: "Real prices, in-program", tag: "Pricing oracle on the rollup", body: "The program reads live Pyth Lazer feeds inside the rollup. The client can never send its own price." },
];

export default function Home() {
  return (
    <main>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('/art/bg-hero.webp')] bg-cover bg-center opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/30 via-ink/40 to-ink" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-24 pt-16 md:grid-cols-[1.1fr_1fr] md:pt-24">
          <div>
            <span className="chip text-cyan">MagicBlock Blitz v11 · Play the Market</span>
            <h1 className="font-display mt-5 text-5xl leading-[1.02] md:text-7xl">
              Nobody can <span className="text-volt text-glow">frontrun</span> your picks.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-mist">
              A five-minute blind trading duel. Draft three leveraged crypto bets in secret, then fight live prices with free, instant moves.
              Highest portfolio takes the pot.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link href="/play" className="btn3d text-lg">Play vs the House</Link>
              <Link href="/play?mode=duel" className="btn3d ghost">Challenge a friend</Link>
            </div>
            <p className="mt-5 text-sm text-mist/80">Devnet only. A burner wallet is created in your browser and topped up for free.</p>
          </div>
          <div className="relative mx-auto h-[420px] w-full max-w-[520px]">
            <img src="/art/card-back.webp" alt="" className="floaty absolute left-[8%] top-[6%] w-[44%] rotate-[-10deg] drop-shadow-[0_30px_40px_rgba(0,0,0,.6)]" />
            <img src="/art/card-back.webp" alt="" className="floaty absolute right-[6%] top-[14%] w-[44%] rotate-[12deg] drop-shadow-[0_30px_40px_rgba(0,0,0,.6)]" style={{ animationDelay: "1.2s" }} />
            <img src="/art/pack.webp" alt="" className="floaty absolute left-1/2 top-[30%] w-[34%] -translate-x-1/2 drop-shadow-[0_30px_50px_rgba(91,46,224,.7)]" style={{ animationDelay: ".6s" }} />
            {COINS.map((c, i) => (
              <img key={c} src={`/art/${c}.webp`} alt={c} className="floaty absolute w-[15%] drop-shadow-[0_12px_18px_rgba(0,0,0,.5)]"
                style={{ left: `${[2, 80, 12, 70, 40, 88, 0, 55][i]}%`, top: `${[70, 72, 40, 2, 85, 40, 15, 62][i]}%`, animationDelay: `${i * 0.4}s` }} />
            ))}
          </div>
        </div>
      </section>

      {/* HOW TO PLAY */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="font-display text-center text-3xl md:text-4xl">One match. Three steps. Five minutes.</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            { n: 1, img: "/art/padlock.webp", t: "Draft blind", b: "8 tokens are dealt. In 30 seconds pick 3 legs: LONG or SHORT, 1x to 50x, with a total leverage budget of 75. Nobody can see them." },
            { n: 2, img: "/art/bolt.webp", t: "Battle live", b: "Picks flip face-up and prices start moving. Use up to 12 free moves: CASH OUT, FLIP, BOOST, SWAP. Get liquidated and the leg shatters." },
            { n: 3, img: "/art/trophy.webp", t: "Take the pot", b: "The crank settles on the clock, the rollup commits to Solana and the winner is paid from an on-chain vault. 2% rake, ties refund." },
          ].map((s) => (
            <div key={s.n} className="panel relative p-7">
              <span className="font-display absolute right-6 top-5 text-5xl text-white/10">{s.n}</span>
              <img src={s.img} alt="" className="h-20 w-20 drop-shadow-[0_10px_16px_rgba(0,0,0,.5)]" />
              <h3 className="font-display mt-4 text-2xl">{s.t}</h3>
              <p className="mt-2 text-mist">{s.b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* WHY ER */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="grid items-start gap-10 md:grid-cols-[1fr_1.4fr]">
          <div className="md:sticky md:top-24">
            <span className="chip text-pink">Why this needs an Ephemeral Rollup</span>
            <h2 className="font-display mt-4 text-3xl md:text-4xl">On a normal chain this game is broken.</h2>
            <p className="mt-4 text-mist">
              Public mempools let anyone read your picks and copy or fade them. Fees and 400 ms blocks make every move a tax. A referee server would have to be trusted with the clock and the prices.
              Frontrunner uses five MagicBlock primitives so none of that is true.
            </p>
            <Link href="/how" className="btn3d cyan mt-6">See the proof</Link>
          </div>
          <div className="grid gap-4">
            {STACK.map((s) => (
              <div key={s.title} className="panel flex gap-5 p-5">
                <img src={s.icon} alt="" className="h-16 w-16 shrink-0" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-xl">{s.title}</h3>
                    <span className="chip text-volt">{s.tag}</span>
                  </div>
                  <p className="mt-1.5 text-mist">{s.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* OPPONENTS */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="font-display text-center text-3xl md:text-4xl">Meet the House</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-mist">The House plays one of four personas, chosen from VRF randomness mixed with the lock slot. Its legs do not exist until you have locked yours.</p>
        <div className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-4">
          {[
            ["dave", "Degen Dave", "Three memes. 25x each."],
            ["wendy", "Whale Wendy", "Majors. Mostly long."],
            ["sniper", "The Sniper", "One leg at 50x."],
            ["hedger", "The Hedger", "Long and short. Survives."],
          ].map(([k, n, d]) => (
            <div key={k} className="panel overflow-hidden p-4 text-center">
              <img src={`/art/${k}.webp`} alt={n} className="mx-auto h-40 w-40 object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,.5)]" />
              <div className="font-display mt-2 text-lg">{n}</div>
              <div className="text-sm text-mist">{d}</div>
            </div>
          ))}
        </div>
        <div className="mt-12 text-center">
          <Link href="/play" className="btn3d text-lg">Deal me in</Link>
        </div>
      </section>
      <Footer />
    </main>
  );
}
