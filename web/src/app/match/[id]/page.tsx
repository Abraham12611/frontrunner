"use client";
import { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { useMatch, startMatch, stopMatch, chainNow, myIndex, submitPicks, playMove, joinMatch, cancelOpen, runSpy } from "@/store/match";
import { POOL, G, PERSONAS, MOVES, legValue, portfolio, pct, F_CASHED, F_DEAD } from "@/game";
import { AssetCard, LegSlot, BudgetBar, TimerRing, LegCard, TugBar, Steps, Overlay, Draft } from "@/components/game";
import { burner, housePda, EXPLORER, EXPLORER_ADDR, matchPda } from "@/chain/client";
import { bus } from "@/store/bus";
import { sound, wireSound } from "@/audio/sfx";
import { winBurst, shake, smallPop } from "@/fx/confetti";

function useNow(ms = 200) {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set((x) => x + 1), ms); return () => clearInterval(t); }, [ms]);
  return chainNow();
}

export default function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const mid = useMemo(() => { try { return BigInt(id); } catch { return null; } }, [id]);
  useEffect(() => {
    wireSound();
    if (mid !== null) startMatch(mid);
    return () => stopMatch();
  }, [mid]);
  const s = useMatch();
  const now = useNow();
  if (mid === null) return <Center>Bad match id.</Center>;
  const m = s.match;
  if (!m) return <Center>{s.error ?? <Loading text="Finding the table…" />}</Center>;

  const me = myIndex(m);
  const house = housePda().toBase58();
  const isHouse = m.mode === 0;

  let view: React.ReactNode;
  if (m.status === 7) view = <Center><div className="font-display text-3xl">Match cancelled</div><p className="mt-2 text-mist">Stake refunded.</p><Link className="btn3d mt-6" href="/play">New match</Link></Center>;
  else if (m.status === 8) view = <Center><div className="font-display text-3xl">Refunded</div><Link className="btn3d mt-6" href="/play">New match</Link></Center>;
  else if (m.status === 0 && !m.boardReady) view = <Dealing />;
  else if (m.status === 0) view = <Waiting me={me} />;
  else if (m.status === 1) view = <Setup />;
  else if (m.status === 2) view = <DraftView now={now} me={me} isHouse={isHouse} />;
  else if (m.status === 3) view = <BattleView now={now} me={me} isHouse={isHouse} house={house} />;
  else view = <ResultView me={me} isHouse={isHouse} />;

  const bg = m.status === 3 ? "bg-battle" : m.status >= 4 ? (m.winnerMask === 1 << me ? "bg-win" : "bg-loss") : "bg-draft";
  return (
    <main className="relative min-h-[calc(100vh-4rem)]">
      <div className={`fixed inset-0 -z-10 bg-cover bg-center opacity-30`} style={{ backgroundImage: `url(/art/${bg}.webp)` }} />
      <div className="fixed inset-0 -z-10 bg-gradient-to-b from-ink/40 via-ink/70 to-ink" />
      <div className="mx-auto max-w-7xl px-4 py-6">
        <MatchHeader />
        {view}
      </div>
      <RevealOverlay />
    </main>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="grid min-h-[60vh] place-items-center text-center"><div>{children}</div></div>;
}
function Loading({ text }: { text: string }) {
  return <div className="flex flex-col items-center gap-4"><img src="/art/card-back.webp" className="floaty h-40" alt="" /><div className="text-mist">{text}</div></div>;
}

function MatchHeader() {
  const { match: m, layer, lastLatency } = useMatch();
  if (!m) return null;
  const pot = (Number(m.stake) * Math.max(2, m.nPlayers)) / 1e9;
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2 text-sm">
      <span className="chip">{m.mode === 0 ? "vs House" : "Duel"}</span>
      <span className="chip text-gold">Pot {pot.toFixed(2)} SOL</span>
      <span className={`chip ${layer === "tee" ? "text-volt" : "text-cyan"}`} title="Where the match account lives right now">
        {layer === "tee" ? "● On the private rollup (TEE)" : "● On Solana devnet"}
      </span>
      {lastLatency !== null && <span className="chip text-volt" title="Your last rollup transaction, send to confirm">⚡ {lastLatency} ms · 0 fees</span>}
      <a className="chip ml-auto hover:bg-white/15" href={EXPLORER_ADDR(matchPda(m.id).toBase58())} target="_blank" rel="noreferrer">Match account ↗</a>
    </div>
  );
}

// ------------------------------------------------------------------ pre-game
function Dealing() {
  useEffect(() => { bus.emit("dealing"); }, []);
  return (
    <Center>
      <motion.img src="/art/pack.webp" alt="" className="mx-auto h-64" animate={{ rotate: [0, -4, 4, -3, 3, 0], scale: [1, 1.03, 1] }} transition={{ repeat: Infinity, duration: 1.2 }} />
      <div className="font-display mt-6 text-3xl">The dealer is shuffling</div>
      <p className="mt-2 text-mist">MagicBlock VRF is drawing 8 of 16 tokens. Nobody, including us, can pick the board.</p>
      <div className="mt-6"><Steps steps={useMatch.getState().steps} /></div>
    </Center>
  );
}

function Waiting({ me }: { me: number }) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const url = typeof window !== "undefined" ? window.location.href : "";
  if (me < 0)
    return (
      <Center>
        <img src="/art/sniper.webp" className="mx-auto h-40" alt="" />
        <div className="font-display mt-4 text-3xl">You have been challenged</div>
        <p className="mt-2 text-mist">Stake {(Number(useMatch.getState().match!.stake) / 1e9).toFixed(2)} SOL to take the other seat.</p>
        <button className="btn3d mt-6 text-lg" disabled={busy} onClick={async () => { setBusy(true); try { await joinMatch(); } finally { setBusy(false); } }}>{busy ? "Joining…" : "Accept the duel"}</button>
      </Center>
    );
  return (
    <Center>
      <img src="/art/cards.webp" className="mx-auto h-36" alt="" />
      <div className="font-display mt-4 text-3xl">Waiting for your opponent</div>
      <p className="mt-2 text-mist">Send this link. The match starts as soon as they join.</p>
      <div className="panel mx-auto mt-5 flex max-w-xl items-center gap-2 p-2">
        <input readOnly value={url} className="flex-1 bg-transparent px-3 font-mono text-sm outline-none" />
        <button className="btn3d sm" onClick={() => { navigator.clipboard.writeText(url); setCopied(true); sound.play("pop"); }}>{copied ? "Copied" : "Copy"}</button>
      </div>
      <button className="mt-6 text-sm text-mist underline hover:text-white" onClick={() => cancelOpen()}>Cancel and refund</button>
    </Center>
  );
}

function Setup() {
  const { match: m, steps } = useMatch();
  return (
    <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
      <div className="panel p-6">
        <div className="font-display text-2xl">Moving the table into the private rollup</div>
        <p className="mt-1 text-mist">Your pick account is delegated to MagicBlock&apos;s TEE validator. Once there, only you can read it.</p>
        <div className="mt-5 grid grid-cols-4 gap-3">
          {m!.board.map((p, i) => (
            <motion.div key={i} initial={{ y: -60, opacity: 0, rotate: -15 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ delay: i * 0.08 }} onAnimationStart={() => i === 0 && bus.emit("deal")}
              className="rounded-2xl border border-white/10 bg-night/70 p-3 text-center">
              <img src={POOL[p].art} alt="" className="mx-auto h-12 w-12" />
              <div className="font-display mt-1 text-sm">{POOL[p].symbol}</div>
            </motion.div>
          ))}
        </div>
      </div>
      <div className="panel p-6">
        <div className="font-display text-lg">Setup</div>
        <div className="mt-3"><Steps steps={steps} /></div>
        <p className="mt-4 text-xs text-mist">Two transactions: one on Solana (delegate), one on the rollup (hide picks + start the crank). After that, no more wallet signatures that cost fees.</p>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ draft
function DraftView({ now, me, isHouse }: { now: number; me: number; isHouse: boolean }) {
  const { match: m, prices, history, myPick, pending, spy, steps, oppPick } = useMatch();
  const [legs, setLegs] = useState<(Draft | null)[]>([null, null, null]);
  const [err, setErr] = useState<string | null>(null);
  const left = m!.draftEndTs - now;
  const used = legs.reduce((a, l) => a + (l?.lev || 0), 0);
  const filled = legs.filter(Boolean).length;
  const lastSec = useRef(99);

  useEffect(() => {
    const s = Math.ceil(left);
    if (s !== lastSec.current) {
      if (s === 10) bus.emit("ten");
      if (s <= 5 && s > 0) bus.emit("tick");
      lastSec.current = s;
    }
  }, [left]);

  const add = (slot: number) => {
    const i = legs.findIndex((l) => l === null);
    if (i < 0) return;
    const lev = Math.min(25, G.levBudget - used);
    if (lev < 1) return;
    const n = legs.slice(); n[i] = { slot, dir: 1, lev }; setLegs(n);
    sound.play("pop");
  };
  const pickedNo = (slot: number) => { const i = legs.findIndex((l) => l?.slot === slot); return i >= 0 ? i + 1 : 0; };
  const lock = async () => {
    setErr(null);
    try { await submitPicks(legs.map((l) => ({ slot: l!.slot, dir: l!.dir, lev: l!.lev }))); smallPop(0.5, 0.85); }
    catch (e: any) { setErr(String(e?.message || e).slice(0, 140)); sound.play("buzz"); }
  };
  const quick = () => {
    const b = m!.board;
    const meme = b.findIndex((p) => POOL[p].class === "meme"), major = b.findIndex((p) => POOL[p].class === "major");
    const meme2 = b.findIndex((p, i) => POOL[p].class === "meme" && i !== meme);
    setLegs([{ slot: meme, dir: 1, lev: 25 }, { slot: meme2, dir: -1, lev: 25 }, { slot: major, dir: 1, lev: 25 }]);
    sound.play("whoosh");
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
      <div>
        <div className="mb-4 flex items-center gap-4">
          <TimerRing left={left} total={G.draftSecs} />
          <div>
            <div className="font-display text-3xl">Draft blind</div>
            <div className="text-mist">Pick 3 legs. Your picks are visible only to you until the lock.</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {m!.board.map((p, i) => (
            <AssetCard key={i} slot={i} poolIdx={p} px={prices[i]} hist={history[i] || []} picked={pickedNo(i)} onClick={() => add(i)} disabled={filled >= 3} />
          ))}
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {legs.map((l, i) => (
            <LegSlot key={i} i={i} leg={l} poolIdx={l ? m!.board[l.slot] : undefined} budgetLeft={G.levBudget - used}
              onChange={(d) => { const n = legs.slice(); n[i] = d; setLegs(n); sound.play("click"); }}
              onClear={() => { const n = legs.slice(); n[i] = null; setLegs(n); }} />
          ))}
        </div>
        <div className="panel mt-4 flex flex-wrap items-center gap-5 p-4">
          <div className="min-w-[220px] flex-1"><BudgetBar used={used} /></div>
          <button className="text-sm text-mist underline hover:text-white" onClick={quick}>Quick pick</button>
          <button className="btn3d text-lg" onClick={lock} disabled={filled < 3 || used > G.levBudget || pending === "submit" || left <= 0}>
            <img src="/art/padlock.webp" alt="" className="h-6 w-6" />
            {pending === "submit" ? "Sealing…" : myPick?.submitted ? "Update picks" : "Lock in"}
          </button>
        </div>
        {err && <div className="mt-2 text-sm text-pink">{err}</div>}
        {myPick?.submitted && (
          <div className="mt-3 text-sm text-volt">✓ Sealed on the rollup: {myPick.legs.map((l) => `${POOL[m!.board[l.slot]].symbol} ${l.dir > 0 ? "▲" : "▼"}${l.lev}x`).join(" · ")}. You can change them until the timer ends.</div>
        )}
      </div>

      <div className="space-y-5">
        <div className="panel p-5">
          <div className="flex items-center gap-4">
            <img src={isHouse ? "/art/dave.webp" : "/art/sniper.webp"} className="h-20 w-20 object-contain" alt="" style={{ filter: isHouse ? "brightness(0) drop-shadow(0 0 8px #5b2ee0)" : undefined }} />
            <div>
              <div className="font-display text-xl">{isHouse ? "The House" : "Opponent"}</div>
              <div className="text-sm text-mist">
                {isHouse ? "Persona hidden. Its legs are generated at lock from VRF + the lock slot, so they do not exist yet." :
                  (m!.submittedMask & (1 << (1 - me))) ? "Locked in ✓" : "Drafting…"}
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => <img key={i} src="/art/card-back.webp" alt="" className="w-full rounded-xl" />)}
          </div>
        </div>
        <div className="panel p-5">
          <div className="flex items-center justify-between">
            <div className="font-display text-lg">🕵️ Spy test</div>
            <button className="btn3d ghost sm" onClick={() => { runSpy(); sound.play("click"); }}>Try to peek</button>
          </div>
          <p className="mt-1 text-sm text-mist">A brand-new wallet asks the TEE rollup for {isHouse ? "your" : "a"} pick account, the same way an opponent or a bot would.</p>
          <div className="mt-3 rounded-xl bg-black/40 p-3 font-mono text-xs">
            <div className="text-mist">getAccountInfo(pick) as a stranger →</div>
            <div className={spy.before ? (spy.before.startsWith("READ") ? "text-pink" : "text-volt") : "text-mist"}>{spy.before ?? "lock in first, then try"}</div>
            {!isHouse && oppPick === null && <div className="mt-1 text-mist">Your view of the opponent&apos;s pick: null (hidden)</div>}
          </div>
        </div>
        <div className="panel p-5 text-sm"><Steps steps={steps} /></div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ reveal
function RevealOverlay() {
  const [show, setShow] = useState(false);
  useEffect(() => { const off = bus.on("reveal", () => { setShow(true); setTimeout(() => setShow(false), 2300); }); return () => { off(); }; }, []);
  return (
    <Overlay show={show}>
      <div className="text-center">
        <motion.div initial={{ scale: 3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 14 }} className="font-display text-7xl text-volt text-glow md:text-8xl">LOCKED</motion.div>
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }} className="font-display mt-4 text-2xl">Picks revealed. Five minutes. Go!</motion.div>
        <div className="mt-8 flex justify-center gap-3">
          {[0, 1, 2].map((i) => (
            <motion.img key={i} src="/art/card-back.webp" className="h-32" initial={{ rotateY: 0 }} animate={{ rotateY: 180, opacity: [1, 1, 0] }} transition={{ delay: 0.6 + i * 0.15, duration: 0.7 }} />
          ))}
        </div>
      </div>
    </Overlay>
  );
}

// ------------------------------------------------------------------ battle
function BattleView({ now, me, isHouse, house }: { now: number; me: number; isHouse: boolean; house: string }) {
  const { match: m, prices, myPick, oppPick, pending, feed } = useMatch();
  const [sel, setSel] = useState<number | null>(null);
  const [swapTo, setSwapTo] = useState<number | null>(null);
  const left = m!.endTs - now;
  const px = prices.map((p) => p?.px);
  const myLegs = myPick?.legs ?? [];
  const oppLegs = isHouse ? m!.houseLegs : oppPick?.legs ?? [];
  const myScore = myPick ? pct(portfolio(myLegs, px, myPick.feesPaid)) : 0;
  const oppScore = oppLegs.length ? pct(portfolio(oppLegs, px, isHouse ? 0n : oppPick?.feesPaid ?? 0n)) : 0;
  const leadRef = useRef<boolean | null>(null);
  const deadRef = useRef<Set<string>>(new Set());
  const lastSec = useRef(999);
  const cooldown = myPick ? Math.max(0, myPick.lastMoveTs + G.moveCooldownSecs - now) : 0;
  const movesLeft = G.maxMoves - (myPick?.movesUsed ?? 0);
  const persona = PERSONAS[m!.housePersona] ?? PERSONAS[0];

  useEffect(() => {
    const lead = myScore >= oppScore;
    if (leadRef.current !== null && lead !== leadRef.current && Math.abs(myScore - oppScore) > 0.05) bus.emit("leadchange");
    leadRef.current = lead;
    const check = (legs: typeof myLegs, who: string) => legs.forEach((l, i) => {
      const v = px[l.slot] === undefined ? l.baseVal : legValue(l, px[l.slot]!);
      const k = `${who}-${i}`;
      if ((v === 0n || (l.flags & F_DEAD)) && !deadRef.current.has(k)) { deadRef.current.add(k); bus.emit("liquidated"); shake(); }
    });
    check(myLegs, "me"); check(oppLegs, "opp");
    const s = Math.ceil(left);
    if (s !== lastSec.current) { if (s === 10) bus.emit("final10"); lastSec.current = s; }
  });

  const doMove = async (kind: number) => {
    if (sel === null) return;
    if (kind === 3 && swapTo === null) return;
    await playMove(kind, sel, kind === 3 ? swapTo! : 0);
    if (kind === 2) smallPop(0.5, 0.8);
    setSwapTo(null);
  };
  const legOk = sel !== null && myLegs[sel] && !(myLegs[sel].flags & (F_CASHED | F_DEAD));
  const canMove = legOk && cooldown <= 0 && movesLeft > 0 && left > G.movesCloseSecs && !pending;

  return (
    <div className={left <= 10 ? "vignette" : ""}>
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <TimerRing left={left} total={G.liveSecs} size={100} />
        <div className="min-w-[260px] flex-1">
          <TugBar me={myScore} opp={oppScore} meLabel="You" oppLabel={isHouse ? persona.name : "Opponent"} />
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_1fr_300px]">
        <div className="space-y-3">
          <div className="font-display text-lg text-cyan">Your legs</div>
          {myLegs.map((l, i) => (
            <LegCard key={i} leg={l} poolIdx={m!.board[l.slot]} px={px[l.slot]} mine selected={sel === i} onSelect={() => { setSel(i); sound.play("click"); }} />
          ))}
          <div className="panel p-4">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-mist">
              <span>{sel === null ? "Select one of your legs" : `Leg ${sel + 1} selected`}</span>
              <span>{movesLeft} moves left · 25 pts each</span>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {MOVES.map((mv) => {
                const boostUsed = mv.kind === 2 && (myPick?.boostsUsed ?? 0) >= G.maxBoosts;
                return (
                  <button key={mv.kind} title={mv.hint} disabled={!canMove || boostUsed || (mv.kind === 3 && swapTo === null && false)}
                    onClick={() => doMove(mv.kind)}
                    className="group relative flex flex-col items-center rounded-2xl border border-white/10 bg-gradient-to-b from-plum to-night p-2 transition enabled:hover:-translate-y-1 enabled:hover:border-volt disabled:opacity-35">
                    <img src={mv.icon} alt="" className="h-10 w-10 transition group-enabled:group-hover:scale-110" />
                    <span className="font-display mt-1 text-[11px]">{mv.label}</span>
                  </button>
                );
              })}
            </div>
            {sel !== null && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-mist">Swap target:</span>
                {m!.board.map((p, i) => i !== myLegs[sel]?.slot && (
                  <button key={i} onClick={() => setSwapTo(i)} className={`flex items-center gap-1 rounded-lg px-1.5 py-1 ${swapTo === i ? "bg-volt text-ink" : "bg-white/8"}`}>
                    <img src={POOL[p].art} className="h-4 w-4" alt="" />{POOL[p].symbol}
                  </button>
                ))}
              </div>
            )}
            {cooldown > 0 && <div className="mt-2 text-xs text-gold">Cooldown {cooldown.toFixed(0)} s</div>}
          </div>
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            {isHouse && <img src={persona.art} className="h-10 w-10 rounded-full bg-night object-contain" alt="" />}
            <div className="font-display text-lg text-pink">{isHouse ? persona.name : "Opponent"}</div>
            {isHouse && <span className="text-xs text-mist">{persona.line}</span>}
          </div>
          {oppLegs.map((l, i) => <LegCard key={i} leg={l} poolIdx={m!.board[l.slot]} px={px[l.slot]} />)}
          {!oppLegs.length && [0, 1, 2].map((i) => <LegCard key={i} leg={{ slot: 0, dir: 1, lev: 1, flags: 0, basePx: 0n, baseVal: 10000n }} poolIdx={0} hidden />)}
        </div>
        <div className="panel max-h-[560px] overflow-y-auto p-4 scrollbar-none">
          <div className="font-display mb-2">Live feed</div>
          <AnimatePresence initial={false}>
            {feed.map((e) => (
              <motion.div key={e.t + e.text} initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="mb-2 rounded-xl bg-white/5 p-2 text-sm">
                <span className={`font-bold ${e.tone === "good" ? "text-volt" : e.tone === "bad" ? "text-pink" : "text-cyan"}`}>{e.who}</span> <span className="text-mist">{e.text}</span>
              </motion.div>
            ))}
          </AnimatePresence>
          {!feed.length && <div className="text-sm text-mist">Moves land here. Every move is a real rollup transaction with no fee and no popup.</div>}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ result
function ResultView({ me, isHouse }: { me: number; isHouse: boolean }) {
  const { match: m, steps, myPick, oppPick, paidSig } = useMatch();
  const settled = m!.status >= 4;
  const tie = m!.winnerMask !== 0 && (m!.winnerMask & (m!.winnerMask - 1)) !== 0;
  const won = !tie && m!.winnerMask === 1 << me;
  const fired = useRef(false);
  useEffect(() => {
    if (!settled || fired.current) return;
    fired.current = true;
    sound.stop("heartbeat");
    if (tie) bus.emit("tie"); else if (won) { bus.emit("win"); winBurst(); } else bus.emit("loss");
  }, [settled, tie, won]);
  const myS = m!.scores[me] ?? 30000n, oppS = m!.scores[me === 0 ? 1 : 0] ?? 30000n;
  const pot = Number(m!.stake) * 2;
  const prize = tie ? Number(m!.stake) : won ? pot - (pot * 2) / 100 : 0;
  const persona = PERSONAS[m!.housePersona] ?? PERSONAS[0];
  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`panel relative overflow-hidden p-8 text-center ${won ? "panel-hi" : ""}`} style={{ filter: !won && !tie ? "saturate(.6)" : undefined }}>
        <img src={won ? "/art/trophy.webp" : tie ? "/art/coins.webp" : "/art/bolt.webp"} className={`mx-auto h-40 ${won ? "floaty" : ""}`} alt="" />
        <div className={`font-display mt-4 text-6xl ${won ? "text-volt text-glow" : tie ? "text-gold" : "text-pink"}`}>{won ? "YOU WIN" : tie ? "TIE" : "YOU LOSE"}</div>
        <div className="mt-3 text-lg text-mist">
          {won ? <>Payout <span className="font-display text-white">{(prize / 1e9).toFixed(4)} SOL</span></> : tie ? "Stakes returned, no rake." : isHouse ? `${persona.name} takes the pot. Better luck next time.` : "Your opponent takes the pot."}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="rounded-2xl bg-black/30 p-4"><div className="text-xs uppercase text-cyan">You</div><div className="font-display text-3xl">{pct(myS).toFixed(2)}%</div><div className="font-mono text-xs text-mist">{myS.toString()} pts</div></div>
          <div className="rounded-2xl bg-black/30 p-4"><div className="text-xs uppercase text-pink">{isHouse ? persona.name : "Opponent"}</div><div className="font-display text-3xl">{pct(oppS).toFixed(2)}%</div><div className="font-mono text-xs text-mist">{oppS.toString()} pts</div></div>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/play" className="btn3d" onClick={() => sound.say("rematch")}>Rematch</Link>
          <button className="btn3d ghost" onClick={() => {
            const t = `I just went ${pct(myS).toFixed(2)}% in a 5-minute blind trading duel on Frontrunner (MagicBlock rollup). ${won ? "Won 🏆" : tie ? "Tied" : "Lost 💀"}`;
            navigator.clipboard.writeText(`${t} ${window.location.origin}`); sound.play("pop");
          }}>Copy brag</button>
        </div>
      </motion.div>
      <div className="space-y-5">
        <div className="panel p-5">
          <div className="font-display text-lg">Settlement</div>
          <ul className="mt-2 space-y-1 text-sm text-mist">
            <li className={m!.status >= 4 ? "text-white" : ""}>{m!.status >= 4 ? "✓" : "…"} Scored by the crank inside the rollup</li>
            <li className={m!.status >= 5 ? "text-white" : ""}>{m!.status >= 5 ? "✓" : "…"} Committed and undelegated to Solana</li>
            <li className={m!.status >= 6 ? "text-white" : ""}>{m!.status >= 6 ? "✓" : "…"} Paid from the on-chain vault</li>
          </ul>
          <div className="mt-3"><Steps steps={steps} /></div>
          {paidSig && <a className="mt-2 block text-sm text-cyan underline" href={EXPLORER(paidSig)} target="_blank" rel="noreferrer">Payout transaction ↗</a>}
        </div>
        <div className="panel p-5">
          <div className="font-display text-lg">Legs at the bell</div>
          <div className="mt-2 space-y-1 text-sm">
            {(myPick?.legs ?? []).map((l, i) => <LegLine key={i} l={l} m={m!} who="You" />)}
            {(isHouse ? m!.houseLegs : oppPick?.legs ?? []).map((l, i) => <LegLine key={`o${i}`} l={l} m={m!} who={isHouse ? persona.name : "Opp"} />)}
          </div>
        </div>
      </div>
    </div>
  );
}

function LegLine({ l, m, who }: { l: any; m: any; who: string }) {
  const v = m.exitPx[l.slot] ? legValue(l, m.exitPx[l.slot]) : l.baseVal;
  const p = (Number(v) - 10000) / 100;
  return (
    <div className="flex items-center gap-2">
      <span className="w-20 truncate text-mist">{who}</span>
      <img src={POOL[m.board[l.slot]].art} className="h-5 w-5" alt="" />
      <span className="font-display">{POOL[m.board[l.slot]].symbol}</span>
      <span className={l.dir > 0 ? "text-cyan" : "text-pink"}>{l.dir > 0 ? "▲" : "▼"}{l.lev}x</span>
      <span className={`ml-auto font-mono ${p >= 0 ? "text-volt" : "text-pink"}`}>{p >= 0 ? "+" : ""}{p.toFixed(2)}%</span>
    </div>
  );
}
