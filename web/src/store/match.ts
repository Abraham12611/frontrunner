"use client";
import { create } from "zustand";
import { Connection, PublicKey } from "@solana/web3.js";
import { permissionPdaFromAccount } from "@magicblock-labs/ephemeral-rollups-sdk";
import {
  base, burner, teeConn, programOn, send, BN, matchPda, pickPda, housePda, crankPda, remaining, feedsFor, decodeFeed,
  TEE_VALIDATOR, PROGRAM_ID, TEE_URL, teeToken, Px,
} from "@/chain/client";
import { Leg, portfolio, POOL } from "@/game";
import { bus } from "@/store/bus";
import { Keypair } from "@solana/web3.js";

export type MatchAcc = {
  id: bigint; creator: string; mode: number; status: number; stake: bigint; nPlayers: number; players: string[];
  boardReady: boolean; board: number[]; createdTs: number; draftStartTs: number; draftEndTs: number; endTs: number; settledTs: number;
  submittedMask: number; entryPx: bigint[]; exitPx: bigint[]; housePersona: number; houseLegs: Leg[]; scores: bigint[]; winnerMask: number; crank: string;
};
export type PickAcc = { owner: string; legs: Leg[]; submitted: boolean; movesUsed: number; boostsUsed: number; lastMoveTs: number; feesPaid: bigint };
export type Step = { key: string; label: string; state: "todo" | "doing" | "done" | "error"; sig?: string; tee?: boolean; ms?: number; err?: string };
export type FeedEvt = { t: number; who: string; text: string; tone?: "good" | "bad" | "info" };

const bi = (x: any) => BigInt(x.toString());
const num = (x: any) => Number(x.toString());
function legOf(l: any): Leg {
  return { slot: l.slot, dir: l.dir, lev: l.lev, flags: l.flags, basePx: bi(l.basePx), baseVal: bi(l.baseVal) };
}
function decodeMatch(a: any): MatchAcc {
  return {
    id: bi(a.id), creator: a.creator.toBase58(), mode: a.mode, status: a.status, stake: bi(a.stake), nPlayers: a.nPlayers,
    players: a.players.map((p: PublicKey) => p.toBase58()), boardReady: a.boardReady, board: Array.from(a.board as number[]),
    createdTs: num(a.createdTs), draftStartTs: num(a.draftStartTs), draftEndTs: num(a.draftEndTs), endTs: num(a.endTs), settledTs: num(a.settledTs),
    submittedMask: a.submittedMask, entryPx: a.entryPx.map(bi), exitPx: a.exitPx.map(bi), housePersona: a.housePersona,
    houseLegs: a.houseLegs.map(legOf), scores: a.scores.map(bi), winnerMask: a.winnerMask, crank: a.crank.toBase58(),
  };
}
function decodePick(a: any): PickAcc {
  return { owner: a.owner.toBase58(), legs: a.legs.map(legOf), submitted: a.submitted, movesUsed: a.movesUsed, boostsUsed: a.boostsUsed, lastMoveTs: num(a.lastMoveTs), feesPaid: bi(a.feesPaid) };
}

type S = {
  id: bigint | null;
  layer: "base" | "tee" | null;
  match: MatchAcc | null;
  myPick: PickAcc | null;
  oppPick: PickAcc | null;
  prices: (Px | undefined)[];
  history: number[][]; // per slot, recent float prices for sparklines
  offset: number; // chain seconds - local seconds
  steps: Step[];
  feed: FeedEvt[];
  error: string | null;
  lastLatency: number | null;
  spy: { before?: string; after?: string } ;
  paidSig?: string;
  pending: string | null;
};

export const useMatch = create<S>(() => ({
  id: null, layer: null, match: null, myPick: null, oppPick: null, prices: [], history: [], offset: 0, steps: [], feed: [], error: null, lastLatency: null, spy: {}, pending: null,
}));

const set = useMatch.setState;
const get = useMatch.getState;

export function chainNow() {
  return Date.now() / 1000 + get().offset;
}

function step(key: string, patch: Partial<Step>) {
  const steps = get().steps.slice();
  const i = steps.findIndex((s) => s.key === key);
  if (i >= 0) steps[i] = { ...steps[i], ...patch };
  else steps.push({ key, label: patch.label || key, state: "todo", ...patch } as Step);
  set({ steps });
}
function feedEvt(e: Omit<FeedEvt, "t">) {
  set({ feed: [{ ...e, t: Date.now() }, ...get().feed].slice(0, 40) });
}

// ----------------------------------------------------------------- controller
let runId = 0;
let tee: Connection | null = null;
let busy = new Set<string>();

async function once(key: string, fn: () => Promise<void>) {
  if (busy.has(key)) return;
  busy.add(key);
  try { await fn(); } finally { setTimeout(() => busy.delete(key), 1500); }
}

export function myIndex(m: MatchAcc | null) {
  if (!m) return -1;
  return m.players.slice(0, m.nPlayers).indexOf(burner().publicKey.toBase58());
}

export async function startMatch(id: bigint) {
  const my = ++runId;
  busy = new Set();
  set({ id, layer: null, match: null, myPick: null, oppPick: null, prices: [], history: Array.from({ length: 8 }, () => []), steps: [], feed: [], error: null, spy: {}, paidSig: undefined, pending: null });
  const kp = burner();
  const pb = programOn(base, kp);
  const mKey = matchPda(id);
  let pt: any = null;
  let prevStatus = -1;

  const loop = async () => {
    if (my !== runId) return;
    try {
      // 1. where does the match live?
      const info = await base.getAccountInfo(mKey);
      if (!info) { set({ error: "Match not found on devnet." }); return setTimeout(loop, 2000); }
      const onBase = info.owner.equals(PROGRAM_ID);
      let m: MatchAcc;
      if (onBase) {
        m = decodeMatch(pb.coder.accounts.decode("match", info.data));
        set({ layer: "base" });
      } else {
        if (!tee) tee = await teeConn(kp);
        if (!pt) pt = programOn(tee, kp);
        const ti = await tee.getAccountInfo(mKey);
        if (!ti) { set({ layer: "tee" }); return setTimeout(loop, 700); }
        m = decodeMatch(pt.coder.accounts.decode("match", ti.data));
        set({ layer: "tee" });
      }
      set({ match: m });
      if (m.status !== prevStatus) { onStatus(prevStatus, m); prevStatus = m.status; }

      const me = myIndex(m);
      const isPlayer = me >= 0;
      const house = housePda().toBase58();
      const humans = m.players.slice(0, m.nPlayers).filter((p) => p !== house).map((p) => new PublicKey(p));
      const picks = humans.map((h) => pickPda(mKey, h));

      // 2. TEE reads: prices + picks
      if (!onBase && tee) {
        if (m.boardReady) {
          const feeds = await tee.getMultipleAccountsInfo(feedsFor(m.board));
          const prices = feeds.map((f) => (f ? decodeFeed(f.data) ?? undefined : undefined));
          const hist = get().history.map((h, i) => {
            const p = prices[i];
            if (!p) return h;
            const v = Number(p.px);
            return h.length && h[h.length - 1] === v ? h : [...h, v].slice(-80);
          });
          const maxTs = Math.max(...prices.map((p) => p?.ts || 0));
          const offset = maxTs ? Math.min(5, Math.max(-30, maxTs - Date.now() / 1000 + 0.4)) : get().offset;
          set({ prices, history: hist, offset });
        }
        const pis = await tee.getMultipleAccountsInfo(picks);
        let myPick: PickAcc | null = null, oppPick: PickAcc | null = null;
        pis.forEach((a, i) => {
          if (!a) return;
          const p = decodePick(pt.coder.accounts.decode("pick", a.data));
          if (humans[i].equals(kp.publicKey)) myPick = p; else oppPick = p;
        });
        set({ myPick, oppPick });
      } else if (onBase && m.boardReady) {
        // before delegation we read prices from the TEE anyway (public feeds) for the draft preview
        try {
          if (!tee) tee = await teeConn(kp);
          const feeds = await tee.getMultipleAccountsInfo(feedsFor(m.board));
          set({ prices: feeds.map((f) => (f ? decodeFeed(f.data) ?? undefined : undefined)) });
        } catch {}
        if (m.status >= 5) {
          const pis = await base.getMultipleAccountsInfo(picks);
          let myPick: PickAcc | null = null, oppPick: PickAcc | null = null;
          pis.forEach((a, i) => {
            if (!a || !a.owner.equals(PROGRAM_ID)) return;
            const p = decodePick(pb.coder.accounts.decode("pick", a.data));
            if (humans[i].equals(kp.publicKey)) myPick = p; else oppPick = p;
          });
          if (myPick || oppPick) set({ myPick, oppPick });
        }
      }

      // 3. drive the state machine (idempotent kicks)
      if (isPlayer) await drive(m, onBase, picks, kp, pb, pt, mKey);
    } catch (e: any) {
      console.warn("loop", e);
    }
    const st = get().match?.status ?? 0;
    setTimeout(loop, st === 3 ? 450 : st === 2 ? 600 : 900);
  };
  loop();
}

export function stopMatch() { runId++; }

function onStatus(prev: number, m: MatchAcc) {
  if (prev === -1) return;
  if (m.status === 2) bus.emit("draft");
  if (m.status === 3) { bus.emit("reveal"); feedEvt({ who: "Crank", text: "Picks locked and revealed. Entry prices stamped.", tone: "info" }); }
  if (m.status === 4) { bus.emit("time"); feedEvt({ who: "Crank", text: "Time! Scores settled inside the rollup.", tone: "info" }); }
  if (m.status === 6) bus.emit("paid");
  const steps = get().steps.map((s) => (s.state === "doing" && ((s.key === "finalize" && m.status >= 5) || (s.key === "payout" && m.status >= 6) || (s.key === "begin" && m.status >= 2) || (s.key === "delegate" && m.status >= 2)) ? { ...s, state: "done" as const } : s));
  set({ steps });
}

async function drive(m: MatchAcc, onBase: boolean, picks: PublicKey[], kp: Keypair, pb: any, pt: any, mKey: PublicKey) {
  const now = chainNow();
  const me = myIndex(m);
  const iAmCreator = me === 0;

  // Ready on base: delegate what is mine (creator delegates the match too)
  if (onBase && m.status === 1) {
    const myPick = pickPda(mKey, kp.publicKey);
    const pi = await base.getAccountInfo(myPick);
    const pickDelegated = pi && !pi.owner.equals(PROGRAM_ID);
    if (iAmCreator || !pickDelegated) {
      await once("delegate", async () => {
        step("delegate", { label: "Delegate to the private rollup (TEE)", state: "doing" });
        const ixs = [];
        if (!pickDelegated) ixs.push(await pb.methods.delegatePick(mKey, kp.publicKey).accounts({ payer: kp.publicKey, validator: TEE_VALIDATOR }).instruction());
        if (iAmCreator) {
          // in a duel, wait until the joiner's pick is delegated before moving the match
          const others = picks.filter((p) => !p.equals(myPick));
          let ok = true;
          for (const o of others) { const oi = await base.getAccountInfo(o); if (!oi || oi.owner.equals(PROGRAM_ID)) ok = false; }
          if (ok) ixs.push(await pb.methods.delegateMatch(new BN(m.id.toString())).accounts({ payer: kp.publicKey, validator: TEE_VALIDATOR }).instruction());
        }
        if (!ixs.length) return;
        const r = await send(base, ixs, kp);
        step("delegate", { state: "done", sig: r.sig, ms: r.ms });
        feedEvt({ who: "You", text: "Match delegated to the MagicBlock TEE rollup.", tone: "info" });
      });
    }
    return;
  }

  if (!pt) return;
  // Ready on TEE: begin draft (permissions + crank)
  if (!onBase && m.status === 1) {
    await once("begin", async () => {
      const infos = await (pt.provider.connection as Connection).getMultipleAccountsInfo(picks);
      if (infos.some((i) => !i)) return; // picks not on the rollup yet
      step("begin", { label: "Hide picks + start the crank", state: "doing" });
      const r = await send(pt.provider.connection, [
        await pt.methods.beginDraft().accounts({ payer: kp.publicKey, matchAcc: mKey, crank: await crankPda(mKey) }).remainingAccounts(remaining(picks, m.board)).instruction(),
      ], kp);
      step("begin", { state: "done", sig: r.sig, tee: true, ms: r.ms });
    });
    return;
  }
  // Kicker: if the crank is late, tick ourselves (idempotent)
  const late = (m.status === 2 && now > m.draftEndTs + 2.5) || (m.status === 3 && now > m.endTs + 2.5);
  if (late) {
    await once("tick", async () => {
      await new Promise((r) => setTimeout(r, Math.random() * 400));
      try {
        await send(pt.provider.connection, [
          await pt.methods.tick().accounts({ matchAcc: mKey }).remainingAccounts(remaining(picks, m.board)).instruction(),
        ], kp, { confirm: false });
      } catch {}
    });
  }
  if (!onBase && m.status === 4) {
    await once("finalize", async () => {
      step("finalize", { label: "Commit result to Solana", state: "doing" });
      const r = await send(pt.provider.connection, [
        await pt.methods.finalize().accounts({ payer: kp.publicKey, matchAcc: mKey }).remainingAccounts(remaining(picks, null)).instruction(),
      ], kp);
      step("finalize", { state: "done", sig: r.sig, tee: true, ms: r.ms });
    });
  }
  if (onBase && m.status === 5) {
    await once("payout", async () => {
      step("payout", { label: "Pay the winner", state: "doing" });
      const cfg = await pb.account.config.fetch(PublicKey.findProgramAddressSync([Buffer.from("config")], PROGRAM_ID)[0]);
      const extra = m.mode === 1 && m.nPlayers > 1 ? [{ pubkey: new PublicKey(m.players[1]), isWritable: true, isSigner: false }] : [];
      const r = await send(base, [
        await pb.methods.payout().accounts({ payer: kp.publicKey, matchAcc: mKey, treasury: cfg.treasury, p0: new PublicKey(m.players[0]) }).remainingAccounts(extra).instruction(),
      ], kp);
      step("payout", { state: "done", sig: r.sig, ms: r.ms });
      set({ paidSig: r.sig });
    });
  }
}

// ----------------------------------------------------------------- player actions
export async function createMatch(mode: 0 | 1, stakeLamports: number): Promise<bigint> {
  const kp = burner();
  const pb = programOn(base, kp);
  const id = BigInt(Date.now()) * 10n + BigInt(Math.floor(Math.random() * 10));
  const ix = await pb.methods.createMatch(new BN(id.toString()), mode, new BN(stakeLamports), Math.floor(Math.random() * 255)).accounts({ creator: kp.publicKey }).instruction();
  const r = await send(base, [ix], kp);
  try { localStorage.setItem(`frontrunner-create-${id}`, r.sig); } catch {}
  return id;
}

export async function joinMatch() {
  const { match, id } = get();
  if (!match || id === null) return;
  const kp = burner();
  const pb = programOn(base, kp);
  set({ pending: "join" });
  try {
    const r = await send(base, [await pb.methods.joinMatch().accounts({ joiner: kp.publicKey, matchAcc: matchPda(id) }).instruction()], kp);
    step("join", { label: "Join the duel", state: "done", sig: r.sig, ms: r.ms });
  } finally { set({ pending: null }); }
}

export async function cancelOpen() {
  const { id } = get();
  if (id === null) return;
  const kp = burner();
  const pb = programOn(base, kp);
  await send(base, [await pb.methods.cancelOpen().accounts({ creator: kp.publicKey, matchAcc: matchPda(id) }).instruction()], kp);
}

export async function submitPicks(legs: { slot: number; dir: number; lev: number }[]) {
  const { id } = get();
  if (id === null) return;
  const kp = burner();
  const t = await teeConn(kp);
  const pt = programOn(t, kp);
  const mKey = matchPda(id);
  set({ pending: "submit" });
  try {
    const r = await send(t, [await pt.methods.submitPicks(legs).accounts({ owner: kp.publicKey, matchAcc: mKey, pick: pickPda(mKey, kp.publicKey) }).instruction()], kp);
    set({ lastLatency: r.ms });
    step("submit", { label: "Picks sealed (private)", state: "done", sig: r.sig, tee: true, ms: r.ms });
    bus.emit("lock");
    runSpy();
    return r;
  } finally { set({ pending: null }); }
}

export async function playMove(kind: number, leg: number, arg: number) {
  const { id, match, myPick } = get();
  if (id === null || !match || !myPick) return;
  const kp = burner();
  const t = await teeConn(kp);
  const pt = programOn(t, kp);
  const mKey = matchPda(id);
  const feeds = feedsFor(match.board);
  const cur = feeds[myPick.legs[leg].slot];
  const nw = kind === 3 ? feeds[arg] : cur;
  set({ pending: `move-${leg}` });
  try {
    const r = await send(t, [await pt.methods.playMove(kind, leg, arg).accounts({ owner: kp.publicKey, matchAcc: mKey, pick: pickPda(mKey, kp.publicKey), feedCur: cur, feedNew: nw }).instruction()], kp);
    set({ lastLatency: r.ms });
    const names = ["CASH OUT", "FLIP", "BOOST", "SWAP"];
    const sym = POOL[match.board[myPick.legs[leg].slot]].symbol;
    feedEvt({ who: "You", text: `${names[kind]} on ${sym}${kind === 3 ? ` → ${POOL[match.board[arg]].symbol}` : ""} · ${r.ms} ms, 0 fees`, tone: "good" });
    bus.emit(kind === 2 ? "boost" : kind === 0 ? "cash" : "move");
    return r;
  } catch (e: any) {
    feedEvt({ who: "You", text: `Move rejected: ${shortErr(e)}`, tone: "bad" });
    bus.emit("error");
  } finally { set({ pending: null }); }
}

function shortErr(e: any) {
  const s = String(e?.message || e);
  const m = s.match(/Custom":(\d+)/);
  const codes: Record<number, string> = { 6011: "cooldown (3 s)", 6012: "no moves left", 6013: "boost already used", 6014: "leg is frozen", 6008: "too late", 6018: "price is stale" };
  if (m) return codes[+m[1]] || `error ${m[1]}`;
  return s.slice(0, 80);
}

/** Spy demo: a fresh, unrelated keypair asks the TEE for our pick account. */
export async function runSpy() {
  const { id } = get();
  if (id === null) return;
  const mKey = matchPda(id);
  const pick = pickPda(mKey, burner().publicKey);
  const spy = Keypair.generate();
  try {
    const c = await teeConn(spy);
    const a = await c.getAccountInfo(pick);
    const v = a ? `READ ${a.data.length} bytes` : "null: account hidden";
    const st = get().match?.status ?? 0;
    set({ spy: st >= 3 ? { ...get().spy, after: v } : { ...get().spy, before: v } });
  } catch (e: any) {
    set({ spy: { ...get().spy, before: `denied: ${String(e?.message || e).slice(0, 60)}` } });
  }
}

export function scoreOf(legs: Leg[] | undefined, fees: bigint) {
  const { prices } = get();
  if (!legs) return 30000n;
  return portfolio(legs, prices.map((p) => p?.px), fees);
}

export { permissionPdaFromAccount, TEE_URL, teeToken };
