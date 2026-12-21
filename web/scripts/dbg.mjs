import { base, program, loadKey, matchPda, PROGRAM_ID } from "./lib.mjs";
const p = program(base, loadKey("frontrunner-test.json"));
const m = matchPda(BigInt(process.argv[2]));
const a = await base.getAccountInfo(m);
console.log("owner", a?.owner.toBase58());
if (a?.owner.equals(PROGRAM_ID)) { const d = p.coder.accounts.decode("match", a.data); console.log("status", d.status, "mask", d.winnerMask, d.scores.map(String)); }
