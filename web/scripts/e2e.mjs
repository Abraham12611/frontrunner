// End-to-end spike on devnet + TEE: VRF deal, delegate, private draft, crank lock, moves, settle, payout.
// Usage: node scripts/e2e.mjs [--init] [--no-wait-settle]
import {
  base, teeConn, program, loadKey, log, sleep, transfer, configPda, housePda, matchPda, vaultPda, pickPda, crankPda,
  remaining, feedsFor, TEE_VALIDATOR, PublicKey, Keypair, ROOT, anchor, TEE_URL,
} from "./lib.mjs";
import fs from "node:fs";

const BN = anchor.BN;
const args = process.argv.slice(2);
const deployer = loadKey("frontrunner-deployer.json");
const player = loadKey("frontrunner-test.json");
const evidence = { started: new Date().toISOString(), txs: {} };
const save = () => fs.writeFileSync(`${ROOT}/evidence/e2e-${evidence.matchId}.json`, JSON.stringify(evidence, null, 2));

const pb = program(base, deployer);

async function ensureInit() {
  const info = await base.getAccountInfo(configPda());
  if (!info) {
    const sig = await pb.methods.initialize(deployer.publicKey).accounts({ admin: deployer.publicKey }).rpc();
    log("initialize", sig);
    evidence.txs.initialize = sig;
  }
  const h = await base.getBalance(housePda());
  if (h < 1.5e9) {
    const sig = await transfer(deployer, housePda(), 2e9 - h);
    log("fund house", sig);
  }
  const pbal = await base.getBalance(player.publicKey);
  if (pbal < 0.3e9) log("fund player", await transfer(deployer, player.publicKey, 1e9));
}

async function main() {
  await ensureInit();
  const pp = program(base, player);
  const id = BigInt(Date.now());
  const m = matchPda(id);
  evidence.matchId = id.toString();
  evidence.match = m.toBase58();

  let t0 = Date.now();
  const sigCreate = await pp.methods
    .createMatch(new BN(id.toString()), 0, new BN(10_000_000), 7)
    .accounts({ creator: player.publicKey })
    .rpc();
  log("create_match (VRF requested)", sigCreate);
  evidence.txs.create_match = sigCreate;

  let acc;
  for (let i = 0; i < 60; i++) {
    acc = await pp.account.match.fetch(m);
    if (acc.boardReady) break;
    await sleep(1000);
  }
  if (!acc.boardReady) throw new Error("VRF callback never arrived");
  evidence.vrfMs = Date.now() - t0;
  const board = Array.from(acc.board);
  log("board dealt in", evidence.vrfMs, "ms:", board, "status", acc.status);
  evidence.board = board;

  const pick = pickPda(m, player.publicKey);
  t0 = Date.now();
  const sigDm = await pp.methods.delegateMatch(new BN(id.toString())).accounts({ payer: player.publicKey, validator: TEE_VALIDATOR }).rpc();
  const sigDp = await pp.methods.delegatePick(m, player.publicKey).accounts({ payer: player.publicKey, validator: TEE_VALIDATOR }).rpc();
  log("delegated", sigDm, sigDp);
  evidence.txs.delegate_match = sigDm;
  evidence.txs.delegate_pick = sigDp;

  const tee = await teeConn(player);
  const pt = program(tee, player);
  for (let i = 0; i < 30; i++) {
    const a = await tee.getAccountInfo(m);
    if (a) break;
    await sleep(1000);
  }
  evidence.delegateMs = Date.now() - t0;

  const sigBd = await pt.methods
    .beginDraft()
    .accounts({ payer: player.publicKey, matchAcc: m, crank: crankPda(m) })
    .remainingAccounts(remaining([pick], board))
    .rpc();
  log("begin_draft", sigBd);
  evidence.txs.begin_draft = sigBd;
  await sleep(1500);
  acc = await pt.account.match.fetch(m);
  log("status", acc.status, "draft_end", acc.draftEndTs.toString(), "crank", acc.crank.toBase58());

  // submit picks: slot0 long 25x, slot3 short 25x, slot5 long 25x
  t0 = Date.now();
  const sigSp = await pt.methods
    .submitPicks([{ slot: 0, dir: 1, lev: 25 }, { slot: 3, dir: -1, lev: 25 }, { slot: 5, dir: 1, lev: 25 }])
    .accounts({ owner: player.publicKey, matchAcc: m, pick })
    .rpc();
  evidence.submitMs = Date.now() - t0;
  log("submit_picks", sigSp, evidence.submitMs, "ms");
  evidence.txs.submit_picks = sigSp;

  // privacy probe: a stranger with its own token tries to read the pick
  const stranger = Keypair.generate();
  try {
    const st = await teeConn(stranger);
    const a = await st.getAccountInfo(pick);
    evidence.privacy = { strangerRead: a ? `LEAK ${a.data.length} bytes` : "null (hidden)" };
  } catch (e) {
    evidence.privacy = { strangerRead: `error: ${e.message.slice(0, 120)}` };
  }
  const own = await tee.getAccountInfo(pick);
  evidence.privacy.ownerRead = own ? `${own.data.length} bytes` : "null";
  log("privacy", evidence.privacy);
  save();

  // wait for the crank to lock (draft_end + a few s); kick ourselves if it does not
  const draftEnd = Number(acc.draftEndTs);
  while (true) {
    acc = await pt.account.match.fetch(m);
    if (acc.status === 3) break;
    const now = Date.now() / 1000;
    if (now > draftEnd + 8) {
      log("crank late, kicking tick");
      try {
        await pt.methods.tick().accounts({ matchAcc: m }).remainingAccounts(remaining([pick], board)).rpc();
      } catch (e) { log("kick err", e.message.slice(0, 200)); }
    }
    await sleep(1000);
  }
  evidence.lockedBy = Date.now() / 1000 > draftEnd + 8 ? "kicker" : "crank";
  log("LIVE. entry px", acc.entryPx.map(String), "house persona", acc.housePersona, "lockedBy", evidence.lockedBy);
  evidence.entryPx = acc.entryPx.map(String);
  evidence.housePersona = acc.housePersona;

  // after reveal, the stranger should be able to read the pick
  try {
    const st = await teeConn(stranger);
    const a = await st.getAccountInfo(pick);
    evidence.privacy.strangerReadAfterLock = a ? `${a.data.length} bytes (public)` : "null";
  } catch (e) { evidence.privacy.strangerReadAfterLock = `error: ${e.message.slice(0, 120)}`; }
  log("after lock", evidence.privacy.strangerReadAfterLock);

  // a move: FLIP leg 1
  await sleep(4000);
  const feeds = feedsFor(board);
  t0 = Date.now();
  try {
    const sigMv = await pt.methods.playMove(1, 1, 0).accounts({ owner: player.publicKey, matchAcc: m, pick, feedCur: feeds[3], feedNew: feeds[3] }).rpc();
    evidence.moveMs = Date.now() - t0;
    evidence.txs.play_move = sigMv;
    log("play_move FLIP", sigMv, evidence.moveMs, "ms");
  } catch (e) { log("move err", e.message.slice(0, 300)); evidence.moveErr = e.message.slice(0, 300); }
  save();

  if (args.includes("--no-wait-settle")) return;
  const endTs = Number(acc.endTs);
  while (true) {
    acc = await pt.account.match.fetch(m);
    if (acc.status >= 4) break;
    if (Date.now() / 1000 > endTs + 8) {
      try { await pt.methods.tick().accounts({ matchAcc: m }).remainingAccounts(remaining([pick], board)).rpc(); } catch {}
    }
    await sleep(3000);
  }
  log("SETTLED scores", acc.scores.map(String), "winner_mask", acc.winnerMask);
  evidence.scores = acc.scores.map(String);
  evidence.winnerMask = acc.winnerMask;

  const sigFin = await pt.methods.finalize().accounts({ payer: player.publicKey, matchAcc: m }).remainingAccounts(remaining([pick], board, { feeds: false })).rpc();
  log("finalize", sigFin);
  evidence.txs.finalize = sigFin;
  for (let i = 0; i < 60; i++) {
    const a = await base.getAccountInfo(m);
    if (a && a.owner.equals(pp.programId)) break;
    await sleep(2000);
  }
  const sigPay = await pp.methods.payout().accounts({ payer: player.publicKey, matchAcc: m, treasury: deployer.publicKey, p0: player.publicKey }).rpc();
  log("payout", sigPay);
  evidence.txs.payout = sigPay;
  save();
}

main().then(() => { save(); process.exit(0); }).catch((e) => { console.error(e); evidence.error = String(e?.message || e); if (evidence.matchId) save(); process.exit(1); });
