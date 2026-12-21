import { Keypair } from "@solana/web3.js";
import { writeFileSync, existsSync } from "node:fs";
const out = {};
for (const w of ["program","deployer","faucet","test"]) {
  const p = `../keys/frontrunner-${w}.json`;
  if (existsSync(p)) { console.error("exists, skipping", p); continue; }
  const kp = Keypair.generate();
  writeFileSync(p, JSON.stringify(Array.from(kp.secretKey)));
  out[w] = kp.publicKey.toBase58();
}
console.log(JSON.stringify(out, null, 2));