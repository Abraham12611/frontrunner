// Shared helpers for node spikes / ops scripts (devnet only).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Connection, Keypair, PublicKey, Transaction, SystemProgram, sendAndConfirmTransaction, ComputeBudgetProgram } from "@solana/web3.js";
import anchor from "@anchor-lang/core";
import nacl from "tweetnacl";
import { getAuthToken, permissionPdaFromAccount, HYDRA_PROGRAM_ID, MAGIC_PROGRAM_ID, MAGIC_CONTEXT_ID, EPHEMERAL_VAULT_ID, PERMISSION_PROGRAM_ID } from "@magicblock-labs/ephemeral-rollups-sdk";

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, "../..");
export const idl = JSON.parse(fs.readFileSync(path.join(ROOT, "web/src/chain/frontrunner.json"), "utf8"));
export const assets = JSON.parse(fs.readFileSync(path.join(ROOT, "shared/assets.json"), "utf8")).assets;

export const BASE_RPC = process.env.BASE_RPC || "https://api.devnet.solana.com";
export const TEE_URL = "https://devnet-tee.magicblock.app";
export const TEE_VALIDATOR = new PublicKey("MTEWGuqxUpYZGFJQcp8tLN7x5v9BSeoFHYWQQ3n3xzo");
export const PROGRAM_ID = new PublicKey(idl.address);
export { HYDRA_PROGRAM_ID, MAGIC_PROGRAM_ID, MAGIC_CONTEXT_ID, EPHEMERAL_VAULT_ID, PERMISSION_PROGRAM_ID, permissionPdaFromAccount };

export const HYDRA_EPHEMERAL_ID = new PublicKey("eHyd5BU8QffvHi4GnXwxrK4WpS7pM2x9UGKHBWii7mf");
export const base = new Connection(BASE_RPC, "confirmed");

export function loadKey(name) {
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(path.join(ROOT, "keys", name), "utf8"))));
}

export function walletOf(kp) {
  return {
    publicKey: kp.publicKey,
    payer: kp,
    signTransaction: async (tx) => { tx.partialSign(kp); return tx; },
    signAllTransactions: async (txs) => { txs.forEach((t) => t.partialSign(kp)); return txs; },
  };
}

export async function teeConn(kp) {
  const { token } = await getAuthToken(TEE_URL, kp.publicKey, async (m) => nacl.sign.detached(m, kp.secretKey));
  return new Connection(`${TEE_URL}?token=${token}`, { commitment: "confirmed", wsEndpoint: `wss://devnet-tee.magicblock.app?token=${token}` });
}

export function program(conn, kp) {
  const provider = new anchor.AnchorProvider(conn, walletOf(kp), { commitment: "confirmed", skipPreflight: true });
  return new anchor.Program(idl, provider);
}

export const u64le = (n) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return b; };
export const pda = (seeds) => PublicKey.findProgramAddressSync(seeds, PROGRAM_ID)[0];
export const configPda = () => pda([Buffer.from("config")]);
export const housePda = () => pda([Buffer.from("house")]);
export const matchPda = (id) => pda([Buffer.from("match"), u64le(id)]);
export const vaultPda = (m) => pda([Buffer.from("vault"), m.toBuffer()]);
export const pickPda = (m, owner) => pda([Buffer.from("pick"), m.toBuffer(), owner.toBuffer()]);

import { createHash } from "node:crypto";
export function crankPda(matchKey) {
  const seed = createHash("sha256").update(Buffer.from("tick")).update(matchKey.toBuffer()).digest();
  return PublicKey.findProgramAddressSync([Buffer.from("crank"), matchKey.toBuffer(), seed], HYDRA_EPHEMERAL_ID)[0];
}

export function feedsFor(board) {
  return board.map((i) => new PublicKey(assets[i].feed));
}

/** remaining accounts for begin_draft / tick: [picks][perms][feeds] */
export function remaining(picks, board, { feeds = true } = {}) {
  const r = [];
  for (const p of picks) r.push({ pubkey: p, isWritable: true, isSigner: false });
  for (const p of picks) r.push({ pubkey: permissionPdaFromAccount(p), isWritable: true, isSigner: false });
  if (feeds) for (const f of feedsFor(board)) r.push({ pubkey: f, isWritable: false, isSigner: false });
  return r;
}

export async function transfer(from, to, lamports) {
  const tx = new Transaction().add(SystemProgram.transfer({ fromPubkey: from.publicKey, toPubkey: to, lamports }));
  return sendAndConfirmTransaction(base, tx, [from]);
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const log = (...a) => console.log(new Date().toISOString().slice(11, 23), ...a);
export { anchor, Keypair, PublicKey, ComputeBudgetProgram };
