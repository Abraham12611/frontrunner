"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useWallet, requestFaucet } from "@/components/WalletChip";
import { sound, wireSound } from "@/audio/sfx";

const STAKES = [
  { lamports: 10_000_000, label: "0.01 SOL", note: "Warm-up" },
  { lamports: 50_000_000, label: "0.05 SOL", note: "High roller" },
];

function Lobby() {
  const router = useRouter();
  const q = useSearchParams();
  const [mode, setMode] = useState<0 | 1>(q.get("mode") === "duel" ? 1 : 0);
  const [stake, setStake] = useState(STAKES[0].lamports);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [join, setJoin] = useState("");
  const { balance, refresh } = useWallet();
  useEffect(() => { wireSound(); refresh(); }, [refresh]);

  const need = stake / 1e9 + 0.012;
  const short = balance !== null && balance < need;

  const start = async () => {
    setErr(null);
    sound.play("click");
    try {
      if (short) {
        setBusy("Getting free test SOL…");
        await requestFaucet();
        await new Promise((r) => setTimeout(r, 1200));
        await refresh();
      }
      setBusy("Creating the match and requesting VRF…");
      const { createMatch } = await import("@/store/match");
      const id = await createMatch(mode, stake);
      sound.play("whoosh");
      router.push(`/match/${id}`);
    } catch (e: any) {
      setErr(String(e?.message || e).slice(0, 200));
      setBusy(null);
    }
  };

  return (
    <main className="relative min-h-[calc(100vh-4rem)]">
      <div className="absolute inset-0 bg-[url('/art/bg-draft.webp')] bg-cover bg-center opacity-35" />
      <div className="absolute inset-0 bg-gradient-to-b from-ink/50 to-ink" />
      <div className="relative mx-auto max-w-5xl px-4 py-12">
        <h1 className="font-display text-center text-4xl md:text-5xl">Pick your table</h1>
        <p className="mt-3 text-center text-mist">A match takes about six minutes: 30 s draft, 5 min battle, a few seconds to settle.</p>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            { m: 0 as const, title: "vs the House", img: "/art/dave.webp", body: "Instant start. The House posts its own stake and plays one of four personas.", tag: "Recommended" },
            { m: 1 as const, title: "Duel a friend", img: "/art/sniper.webp", body: "Share a link. Both of you draft blind at the same time.", tag: "1v1" },
          ].map((c) => (
            <button key={c.m} onClick={() => { setMode(c.m); sound.play("pop"); }}
              className={`panel p-6 text-left transition hover:-translate-y-1 ${mode === c.m ? "panel-hi" : ""}`}>
              <div className="flex items-start justify-between">
                <img src={c.img} alt="" className="h-24 w-24 object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,.5)]" />
                <span className="chip text-volt">{c.tag}</span>
              </div>
              <div className="font-display mt-3 text-2xl">{c.title}</div>
              <p className="mt-1 text-sm text-mist">{c.body}</p>
            </button>
          ))}
          <div className="panel p-6 opacity-60">
            <div className="flex items-start justify-between">
              <img src="/art/crown.webp" alt="" className="h-24 w-24 object-contain grayscale" />
              <span className="chip">Soon</span>
            </div>
            <div className="font-display mt-3 text-2xl">Royale</div>
            <p className="mt-1 text-sm text-mist">Four players, one pot. The accounts already hold four seats.</p>
          </div>
        </div>

        <div className="panel mt-8 flex flex-wrap items-center justify-between gap-6 p-6">
          <div>
            <div className="text-sm font-bold uppercase tracking-wider text-mist">Stake per player</div>
            <div className="mt-3 flex gap-3">
              {STAKES.map((s) => (
                <button key={s.lamports} onClick={() => { setStake(s.lamports); sound.play("pop"); }}
                  className={`rounded-2xl border px-5 py-3 text-left transition ${stake === s.lamports ? "border-volt bg-volt/10" : "border-white/15 hover:border-white/40"}`}>
                  <div className="font-display text-xl">{s.label}</div>
                  <div className="text-xs text-mist">{s.note}</div>
                </button>
              ))}
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-mist">Pot <span className="font-display text-white">{((stake * 2) / 1e9).toFixed(2)} SOL</span> · winner gets 98%</div>
            <button onClick={start} disabled={!!busy} className="btn3d mt-3 text-lg">
              {busy ? "Working…" : mode === 0 ? "Deal me in" : "Create duel link"}
            </button>
            {short && !busy && <div className="mt-2 text-xs text-gold">Low balance: we will top you up with free devnet SOL first.</div>}
          </div>
        </div>
        {busy && <div className="mt-4 text-center text-cyan">{busy}</div>}
        {err && <div className="mt-4 rounded-xl border border-pink/40 bg-pink/10 p-3 text-center text-sm text-pink">{err}</div>}

        <div className="panel mt-8 flex flex-wrap items-center gap-3 p-5">
          <div className="font-display">Have a duel link?</div>
          <input value={join} onChange={(e) => setJoin(e.target.value)} placeholder="Paste a match link or id"
            className="min-w-[240px] flex-1 rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 outline-none focus:border-cyan" />
          <button className="btn3d cyan sm" onClick={() => { const id = join.trim().split("/").pop(); if (id) router.push(`/match/${id}`); }}>Open</button>
        </div>
      </div>
    </main>
  );
}

export default function Play() {
  return <Suspense><Lobby /></Suspense>;
}
