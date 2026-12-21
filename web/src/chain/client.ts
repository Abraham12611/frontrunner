"use client";
import { Buffer } from "buffer";
if (typeof window !== "undefined") (window as any).Buffer = (window as any).Buffer || Buffer;

import { Connection, Keypair, PublicKey, Transaction, TransactionInstruction, SystemProgram, AccountMeta } from "@solana/web3.js";
import * as anchor from "@anchor-lang/core";
import nacl from "tweetnacl";
import { getAuthToken, permissionPdaFromAccount } from "@magicblock-labs/ephemeral-rollups-sdk";
import idl from "./frontrunner.json";
import { POOL } from "@/game";

export const BASE_RPC = process.env.NEXT_PUBLIC_BASE_RPC || "https://api.devnet.solana.com";
export const TEE_URL = process.env.NEXT_PUBLIC_TEE_URL || "https://devnet-tee.magicblock.app";
export const TEE_WS = TEE_URL.replace("https://", "wss://");
export const TEE_VALIDATOR = new PublicKey("MTEWGuqxUpYZGFJQcp8tLN7x5v9BSeoFHYWQQ3n3xzo");
export const PROGRAM_ID = new PublicKey((idl as any).address);
export const HYDRA_EPHEMERAL_ID = new PublicKey("eHyd5BU8QffvHi4GnXwxrK4WpS7pM2x9UGKHBWii7mf");
export const EXPLORER = (sig: string, tee = false) =>
  tee
    ? `https://explorer.solana.com/tx/${sig}?cluster=custom&customUrl=${encodeURIComponent(TEE_URL)}`
    : `https://explorer.solana.com/tx/${sig}?cluster=devnet`;
export const EXPLORER_ADDR = (a: string) => `https://explorer.solana.com/address/${a}?cluster=devnet`;

export const base = new Connection(BASE_RPC, "confirmed");

// ------------------------------------------------------------------ burner wallet
const BURNER_KEY = "frontrunner-burner-v1";
let _burner: Keypair | null = null;
export function burner(): Keypair {
  if (_burner) return _burner;
  const raw = typeof window !== "undefined" ? localStorage.getItem(BURNER_KEY) : null;
  _burner = raw ? Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw))) : Keypair.generate();
  if (!raw && typeof window !== "undefined") localStorage.setItem(BURNER_KEY, JSON.stringify(Array.from(_burner.secretKey)));
  return _burner;
}

function walletOf(kp: Keypair) {
  return {
    publicKey: kp.publicKey,
    signTransaction: async (tx: any) => { tx.partialSign(kp); return tx; },
    signAllTransactions: async (txs: any[]) => { txs.forEach((t) => t.partialSign(kp)); return txs; },
  } as any;
}

// ------------------------------------------------------------------ TEE auth
const tokenCache = new Map<string, { token: string; expiresAt: number }>();
export async function teeToken(kp: Keypair): Promise<string> {
  const k = kp.publicKey.toBase58();
  const lsKey = `frontrunner-tee-token-${k}`;
  const mem = tokenCache.get(k) || (typeof window !== "undefined" ? JSON.parse(localStorage.getItem(lsKey) || "null") : null);
  if (mem && mem.expiresAt > Date.now() + 60_000) return mem.token;
  const t = await getAuthToken(TEE_URL, kp.publicKey, async (m: Uint8Array) => nacl.sign.detached(m, kp.secretKey));
  const v = { token: t.token, expiresAt: t.expiresAt > 1e12 ? t.expiresAt : t.expiresAt * 1000 };
  tokenCache.set(k, v);
  if (typeof window !== "undefined") localStorage.setItem(lsKey, JSON.stringify(v));
  return v.token;
}

const teeConns = new Map<string, Connection>();
export async function teeConn(kp: Keypair): Promise<Connection> {
  const tok = await teeToken(kp);
  const key = kp.publicKey.toBase58() + tok.slice(0, 8);
  if (!teeConns.has(key)) teeConns.set(key, new Connection(`${TEE_URL}?token=${tok}`, { commitment: "confirmed", wsEndpoint: `${TEE_WS}?token=${tok}` }));
  return teeConns.get(key)!;
}

export function programOn(conn: Connection, kp: Keypair): any {
  const provider = new anchor.AnchorProvider(conn, walletOf(kp), { commitment: "confirmed", skipPreflight: true });
  return new anchor.Program(idl as any, provider);
}

// ------------------------------------------------------------------ PDAs
export const BN = anchor.BN;
const u64le = (n: bigint) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(n); return b; };
const pda = (seeds: Buffer[]) => PublicKey.findProgramAddressSync(seeds, PROGRAM_ID)[0];
export const housePda = () => pda([Buffer.from("house")]);
export const configPda = () => pda([Buffer.from("config")]);
export const matchPda = (id: bigint) => pda([Buffer.from("match"), u64le(id)]);
export const vaultPda = (m: PublicKey) => pda([Buffer.from("vault"), m.toBuffer()]);
export const pickPda = (m: PublicKey, owner: PublicKey) => pda([Buffer.from("pick"), m.toBuffer(), owner.toBuffer()]);
export async function crankPda(m: PublicKey) {
  const seed = new Uint8Array(await crypto.subtle.digest("SHA-256", Buffer.concat([Buffer.from("tick"), m.toBuffer()])));
  return PublicKey.findProgramAddressSync([Buffer.from("crank"), m.toBuffer(), Buffer.from(seed)], HYDRA_EPHEMERAL_ID)[0];
}
export const feedsFor = (board: number[]) => board.map((i) => new PublicKey(POOL[i].feed));

export function remaining(picks: PublicKey[], board: number[] | null): AccountMeta[] {
  const r: AccountMeta[] = [];
  for (const p of picks) r.push({ pubkey: p, isWritable: true, isSigner: false });
  for (const p of picks) r.push({ pubkey: permissionPdaFromAccount(p), isWritable: true, isSigner: false });
  if (board) for (const f of feedsFor(board)) r.push({ pubkey: f, isWritable: false, isSigner: false });
  return r;
}

// ------------------------------------------------------------------ tx pipeline
export type Sent = { sig: string; ms: number };
export async function send(conn: Connection, ixs: TransactionInstruction[], kp: Keypair, opts: { confirm?: boolean; timeoutMs?: number } = {}): Promise<Sent> {
  const t0 = performance.now();
  const tx = new Transaction();
  tx.add(...ixs);
  tx.feePayer = kp.publicKey;
  tx.recentBlockhash = (await conn.getLatestBlockhash("confirmed")).blockhash;
  tx.sign(kp);
  const sig = await conn.sendRawTransaction(tx.serialize(), { skipPreflight: true, maxRetries: 3 });
  if (opts.confirm === false) return { sig, ms: Math.round(performance.now() - t0) };
  const deadline = Date.now() + (opts.timeoutMs ?? 30_000);
  while (Date.now() < deadline) {
    const st = (await conn.getSignatureStatuses([sig])).value[0];
    if (st?.err) throw new TxError(sig, st.err);
    if (st && (st.confirmationStatus === "confirmed" || st.confirmationStatus === "finalized")) return { sig, ms: Math.round(performance.now() - t0) };
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new TxError(sig, "timeout");
}

export class TxError extends Error {
  constructor(public sig: string, public detail: any) {
    super(`Transaction failed: ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
  }
}

export async function transferIx(from: PublicKey, to: PublicKey, lamports: number) {
  return SystemProgram.transfer({ fromPubkey: from, toPubkey: to, lamports });
}

// ------------------------------------------------------------------ oracle feeds
export type Px = { px: bigint; ts: number };
export function decodeFeed(data: Uint8Array): Px | null {
  if (data.length < 101) return null;
  const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
  return { px: dv.getBigInt64(73, true), ts: Number(dv.getBigInt64(93, true)) };
}
