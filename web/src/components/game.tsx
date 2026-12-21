"use client";
import { motion, AnimatePresence } from "motion/react";
import { POOL, fmtPx, legValue, Leg, F_CASHED, F_DEAD, G } from "@/game";
import type { Px } from "@/chain/client";
import { EXPLORER } from "@/chain/client";
import type { Step } from "@/store/match";

export function Spark({ data, up }: { data: number[]; up?: boolean }) {
  if (data.length < 2) return <div className="h-8" />;
  const min = Math.min(...data), max = Math.max(...data);
  const span = max - min || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${30 - ((v - min) / span) * 28}`).join(" ");
  const rising = up ?? data[data.length - 1] >= data[0];
  return (
    <svg viewBox="0 0 100 32" className="h-8 w-full" preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={rising ? "#c6ff3d" : "#ff3d8b"} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function TimerRing({ left, total, size = 92, danger = 10 }: { left: number; total: number; size?: number; danger?: number }) {
  const r = size / 2 - 7;
  const c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, left / total));
  const hot = left <= danger;
  const mm = Math.floor(Math.max(0, left) / 60), ss = Math.floor(Math.max(0, left) % 60);
  return (
    <div className={`relative grid place-items-center rounded-full ${hot ? "pulse-danger" : ""}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,.1)" strokeWidth="8" fill="rgba(10,5,30,.7)" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={hot ? "#ff3d8b" : "#c6ff3d"} strokeWidth="8" fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - frac)} style={{ transition: "stroke-dashoffset .25s linear" }} />
      </svg>
      <div className={`font-display absolute text-xl ${hot ? "text-pink" : ""}`} aria-live="polite">
        {total > 60 ? `${mm}:${String(ss).padStart(2, "0")}` : Math.ceil(Math.max(0, left))}
      </div>
    </div>
  );
}

export function AssetCard({ slot, poolIdx, px, hist, picked, onClick, disabled }: {
  slot: number; poolIdx: number; px?: Px; hist: number[]; picked?: number; onClick?: () => void; disabled?: boolean;
}) {
  const a = POOL[poolIdx];
  const chg = hist.length > 1 ? ((hist[hist.length - 1] - hist[0]) / hist[0]) * 100 : 0;
  return (
    <motion.button
      layout
      initial={{ opacity: 0, y: -40, rotate: -8, scale: 0.8 }}
      animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
      transition={{ delay: slot * 0.07, type: "spring", stiffness: 260, damping: 20 }}
      whileHover={disabled ? {} : { y: -6, rotate: slot % 2 ? 1.5 : -1.5 }}
      whileTap={disabled ? {} : { scale: 0.96 }}
      onClick={onClick}
      disabled={disabled}
      className={`relative overflow-hidden rounded-2xl border p-3 text-left transition ${picked ? "border-volt bg-volt/10 shadow-[0_0_30px_-8px_#c6ff3d]" : "border-white/12 bg-gradient-to-b from-plum/90 to-night/90 hover:border-white/35"}`}
    >
      {!!picked && <span className="font-display absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-volt text-sm text-ink">{picked}</span>}
      <div className="flex items-center gap-3">
        <img src={a.art} alt={a.symbol} className="h-12 w-12 drop-shadow-[0_6px_10px_rgba(0,0,0,.5)]" />
        <div className="min-w-0 pr-6">
          <div className={`font-display leading-none truncate ${a.symbol.length > 5 ? "text-sm" : "text-lg"}`}>{a.symbol}</div>
          <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${a.class === "meme" ? "bg-pink/20 text-pink" : "bg-cyan/15 text-cyan"}`}>{a.class}</span>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-x-2">
        <div className="font-mono text-sm truncate">{fmtPx(px?.px, a.expo)}</div>
        <div className={`font-mono text-[11px] ${chg >= 0 ? "text-volt" : "text-pink"}`}>{chg >= 0 ? "▲" : "▼"} {Math.abs(chg).toFixed(3)}%</div>
      </div>
      <Spark data={hist} />
    </motion.button>
  );
}

export type Draft = { slot: number; dir: 1 | -1; lev: number };
const CHIPS = G.leverageChips as number[];

export function LegSlot({ i, leg, poolIdx, budgetLeft, onChange, onClear }: {
  i: number; leg: Draft | null; poolIdx?: number; budgetLeft: number; onChange: (d: Draft) => void; onClear: () => void;
}) {
  if (!leg || poolIdx === undefined)
    return (
      <div className="grid h-full min-h-[148px] place-items-center rounded-2xl border-2 border-dashed border-white/15 p-4 text-center text-mist">
        <div><div className="font-display text-2xl text-white/30">LEG {i + 1}</div><div className="text-xs">Tap a token on the board</div></div>
      </div>
    );
  const a = POOL[poolIdx];
  const maxLev = leg.lev + budgetLeft;
  return (
    <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="panel relative p-4">
      <button onClick={onClear} className="absolute right-3 top-3 text-mist hover:text-white" aria-label="Remove leg">✕</button>
      <div className="flex items-center gap-3">
        <img src={a.art} alt="" className="h-10 w-10" />
        <div className="font-display text-lg">{a.symbol}</div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={() => onChange({ ...leg, dir: 1 })} className={`rounded-xl py-2 font-display text-sm transition ${leg.dir === 1 ? "bg-cyan text-ink shadow-[0_4px_0_#0a6f86]" : "bg-white/5 text-cyan"}`}>▲ LONG</button>
        <button onClick={() => onChange({ ...leg, dir: -1 })} className={`rounded-xl py-2 font-display text-sm transition ${leg.dir === -1 ? "bg-pink text-white shadow-[0_4px_0_#7e0b3a]" : "bg-white/5 text-pink"}`}>▼ SHORT</button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {CHIPS.map((c) => (
          <button key={c} disabled={c > maxLev} onClick={() => onChange({ ...leg, lev: c })}
            className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold transition disabled:opacity-25 ${leg.lev === c ? "bg-volt text-ink" : "bg-white/8 hover:bg-white/15"}`}>{c}x</button>
        ))}
        <div className="ml-auto flex items-center gap-1">
          <button className="h-6 w-6 rounded bg-white/10" onClick={() => onChange({ ...leg, lev: Math.max(1, leg.lev - 1) })}>−</button>
          <span className="w-9 text-center font-mono text-sm">{leg.lev}x</span>
          <button className="h-6 w-6 rounded bg-white/10" disabled={leg.lev >= Math.min(50, maxLev)} onClick={() => onChange({ ...leg, lev: Math.min(50, maxLev, leg.lev + 1) })}>+</button>
        </div>
      </div>
      <div className="mt-2 text-[11px] text-mist">Liquidated at a {(100 / leg.lev).toFixed(1)}% move against you</div>
    </motion.div>
  );
}

export function BudgetBar({ used }: { used: number }) {
  const max = G.levBudget;
  return (
    <div>
      <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-mist">
        <span>Leverage budget</span><span className={used > max ? "text-pink" : "text-white"}>{used} / {max}</span>
      </div>
      <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-white/10">
        <motion.div className="h-full rounded-full bg-gradient-to-r from-cyan via-volt to-gold" animate={{ width: `${Math.min(100, (used / max) * 100)}%` }} />
      </div>
    </div>
  );
}

export function LegCard({ leg, poolIdx, px, mine, selected, onSelect, hidden }: {
  leg: Leg; poolIdx: number; px?: bigint; mine?: boolean; selected?: boolean; onSelect?: () => void; hidden?: boolean;
}) {
  const a = POOL[poolIdx];
  const v = px === undefined ? leg.baseVal : legValue(leg, px);
  const pnl = (Number(v) - 10000) / 100;
  const dead = (leg.flags & F_DEAD) !== 0 || v === 0n;
  const cashed = (leg.flags & F_CASHED) !== 0;
  return (
    <motion.button
      layout
      onClick={onSelect}
      disabled={!mine || dead || cashed}
      animate={dead ? { rotate: [0, -3, 3, 0], opacity: 0.55, filter: "grayscale(1)" } : { opacity: 1, filter: "grayscale(0)" }}
      className={`relative w-full overflow-hidden rounded-2xl border p-3 text-left transition ${selected ? "border-volt bg-volt/10 shadow-[0_0_28px_-6px_#c6ff3d]" : "border-white/12 bg-night/80"} ${mine && !dead && !cashed ? "hover:border-white/40" : ""}`}
    >
      {hidden ? (
        <div className="flex h-[76px] items-center gap-3"><img src="/art/card-back.webp" className="h-[76px]" alt="" /><span className="text-mist">Face down</span></div>
      ) : (
        <>
          <div className="flex items-center gap-2.5">
            <img src={a.art} alt="" className="h-9 w-9" />
            <div className="font-display">{a.symbol}</div>
            <span className={`rounded-md px-1.5 py-0.5 font-display text-[11px] ${leg.dir === 1 ? "bg-cyan/20 text-cyan" : "bg-pink/20 text-pink"}`}>{leg.dir === 1 ? "▲ LONG" : "▼ SHORT"}</span>
            <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[11px]">{leg.lev}x</span>
            {cashed && <span className="ml-auto chip !text-gold">Cashed</span>}
            {dead && <span className="ml-auto chip !text-pink">Liquidated</span>}
          </div>
          <div className="mt-2 flex items-end justify-between">
            <motion.div key={String(v)} initial={{ scale: 1.08 }} animate={{ scale: 1 }} className="font-display text-2xl">{Number(v).toLocaleString()}</motion.div>
            <div className={`font-display text-lg ${pnl >= 0 ? "text-volt" : "text-pink"}`}>{pnl >= 0 ? "+" : ""}{pnl.toFixed(2)}%</div>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className={`h-full ${pnl >= 0 ? "bg-volt" : "bg-pink"}`} style={{ width: `${Math.min(100, Math.abs(pnl))}%` }} />
          </div>
        </>
      )}
      {dead && <img src="/art/bolt.webp" alt="" className="pointer-events-none absolute -right-2 -top-2 h-12 w-12 opacity-80" />}
    </motion.button>
  );
}

export function TugBar({ me, opp, meLabel, oppLabel }: { me: number; opp: number; meLabel: string; oppLabel: string }) {
  const diff = Math.max(-1, Math.min(1, (me - opp) / 8));
  const pos = 50 + diff * 45;
  return (
    <div className="panel p-4">
      <div className="flex items-end justify-between">
        <div><div className="text-xs font-bold uppercase text-cyan">{meLabel}</div><div className={`font-display text-3xl ${me >= 0 ? "text-volt" : "text-pink"}`}>{me >= 0 ? "+" : ""}{me.toFixed(2)}%</div></div>
        <img src="/art/crown.webp" alt="leader" className={`h-10 w-10 transition-transform duration-500 ${me >= opp ? "-translate-x-[40%]" : "translate-x-[40%]"}`} />
        <div className="text-right"><div className="text-xs font-bold uppercase text-pink">{oppLabel}</div><div className={`font-display text-3xl ${opp >= 0 ? "text-volt" : "text-pink"}`}>{opp >= 0 ? "+" : ""}{opp.toFixed(2)}%</div></div>
      </div>
      <div className="relative mt-3 h-5 overflow-hidden rounded-full bg-gradient-to-r from-cyan/70 to-pink/70">
        <motion.div className="absolute inset-y-0 left-0 bg-cyan" animate={{ width: `${pos}%` }} transition={{ type: "spring", stiffness: 120, damping: 18 }} />
        <motion.div className="absolute top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-ink bg-volt shadow-[0_0_20px_#c6ff3d]" animate={{ left: `${pos}%` }} transition={{ type: "spring", stiffness: 120, damping: 18 }} />
      </div>
    </div>
  );
}

export function Steps({ steps }: { steps: Step[] }) {
  if (!steps.length) return null;
  return (
    <ul className="space-y-1.5 text-sm">
      {steps.map((s) => (
        <li key={s.key} className="flex items-center gap-2">
          <span className={`grid h-5 w-5 place-items-center rounded-full text-[10px] ${s.state === "done" ? "bg-volt text-ink" : s.state === "error" ? "bg-pink" : "bg-white/15"}`}>{s.state === "done" ? "✓" : s.state === "doing" ? "…" : "•"}</span>
          <span className={s.state === "done" ? "text-white" : "text-mist"}>{s.label}</span>
          {s.ms !== undefined && <span className="font-mono text-[11px] text-mist">{s.ms} ms</span>}
          {s.sig && <a className="font-mono text-[11px] text-cyan underline" href={EXPLORER(s.sig, s.tee)} target="_blank" rel="noreferrer">tx</a>}
        </li>
      ))}
    </ul>
  );
}

export function Overlay({ show, children }: { show: boolean; children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-ink/85 backdrop-blur-sm">
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
