"use client";
import { useEffect, useState } from "react";
import { base, burner, EXPLORER_ADDR } from "@/chain/client";
import { create } from "zustand";

export const useWallet = create<{ balance: number | null; refresh: () => Promise<void> }>((set) => ({
  balance: null,
  refresh: async () => {
    try { set({ balance: (await base.getBalance(burner().publicKey)) / 1e9 }); } catch {}
  },
}));

export async function requestFaucet(): Promise<string> {
  const r = await fetch("/api/faucet", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ wallet: burner().publicKey.toBase58() }) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || "faucet failed");
  return j.sig;
}

export function WalletChip() {
  const { balance, refresh } = useWallet();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const pk = burner().publicKey.toBase58();
  useEffect(() => { refresh(); const t = setInterval(refresh, 8000); return () => clearInterval(t); }, [refresh]);
  const drip = async () => {
    setBusy(true); setMsg(null);
    try { await requestFaucet(); setMsg("+0.1 SOL"); setTimeout(refresh, 1500); }
    catch (e: any) { setMsg(e.message); }
    finally { setBusy(false); setTimeout(() => setMsg(null), 4000); }
  };
  return (
    <div className="flex items-center gap-2">
      {balance !== null && balance < 0.08 && (
        <button onClick={drip} disabled={busy} className="btn3d sm">{busy ? "…" : "Get test SOL"}</button>
      )}
      <a href={EXPLORER_ADDR(pk)} target="_blank" rel="noreferrer" className="chip !normal-case !text-[.75rem] hover:bg-white/15" title="Your burner wallet (stored in this browser)">
        <span className="h-2 w-2 rounded-full bg-volt shadow-[0_0_8px_#c6ff3d]" />
        {pk.slice(0, 4)}…{pk.slice(-4)}
        <span className="text-mist">{balance === null ? "" : `${balance.toFixed(3)} SOL`}</span>
      </a>
      {msg && <span className="text-xs text-volt">{msg}</span>}
    </div>
  );
}
