import { base, program, loadKey, matchPda } from "./lib.mjs";
const p = program(base, loadKey("frontrunner-test.json"));
const m = matchPda(17978427628436n);
const a = await base.getAccountInfo(m);
console.log(a?.owner.toBase58(), a?.data.length);
for (const n of ["Match", "match"]) { try { const d = p.coder.accounts.decode(n, a.data); console.log(n, "ok", d.status, d.boardReady); } catch (e) { console.log(n, "ERR", e.message); } }
