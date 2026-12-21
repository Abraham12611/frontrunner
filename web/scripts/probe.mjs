// Probe TEE slot rate, crank account state, and raw send latency.
import { teeConn, loadKey, PublicKey, log, sleep, HYDRA_EPHEMERAL_ID } from "./lib.mjs";
const kp = loadKey("frontrunner-test.json");
const tee = await teeConn(kp);
const s1 = await tee.getSlot(); const t1 = Date.now();
await sleep(5000);
const s2 = await tee.getSlot(); const t2 = Date.now();
log("TEE slots/s", ((s2 - s1) / ((t2 - t1) / 1000)).toFixed(1), "slot", s2);
const crank = process.argv[2];
if (crank) {
  const a = await tee.getAccountInfo(new PublicKey(crank));
  log("crank", a ? { owner: a.owner.toBase58(), len: a.data.length, lamports: a.lamports } : null);
  if (a) console.log(Buffer.from(a.data.slice(0, 160)).toString("hex"));
}
// blockhash round trip
let t = Date.now(); await tee.getLatestBlockhash(); log("getLatestBlockhash ms", Date.now() - t);
