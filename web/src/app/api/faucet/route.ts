import { NextResponse } from "next/server";
import { Connection, Keypair, PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction } from "@solana/web3.js";

export const runtime = "nodejs";
const DRIP = 0.1e9;
const seen = new Map<string, number>();

export async function POST(req: Request) {
  try {
    const { wallet } = await req.json();
    let to: PublicKey;
    try { to = new PublicKey(String(wallet)); } catch { return NextResponse.json({ error: "bad wallet" }, { status: 400 }); }
    const k = to.toBase58();
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "?";
    const now = Date.now();
    for (const [key, win] of [[k, 10 * 60_000], [`ip:${ip}`, 60_000]] as const) {
      const last = seen.get(key) || 0;
      if (now - last < win) return NextResponse.json({ error: "One drip per 10 minutes. Try faucet.solana.com" }, { status: 429 });
    }
    const raw = process.env.FRONTRUNNER_FAUCET_KEYPAIR;
    if (!raw) return NextResponse.json({ error: "faucet not configured" }, { status: 500 });
    const kp = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw)));
    const conn = new Connection(process.env.NEXT_PUBLIC_BASE_RPC || "https://api.devnet.solana.com", "confirmed");
    const bal = await conn.getBalance(to);
    if (bal > 1e9) return NextResponse.json({ error: "You already have enough test SOL" }, { status: 400 });
    const tx = new Transaction().add(SystemProgram.transfer({ fromPubkey: kp.publicKey, toPubkey: to, lamports: DRIP }));
    const sig = await sendAndConfirmTransaction(conn, tx, [kp], { commitment: "confirmed" });
    seen.set(k, now); seen.set(`ip:${ip}`, now);
    return NextResponse.json({ sig });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e).slice(0, 160) }, { status: 500 });
  }
}
