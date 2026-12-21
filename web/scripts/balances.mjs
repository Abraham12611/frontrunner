import { base, loadKey, housePda } from "./lib.mjs";
const show = async (n, pk) => console.log(n, (await base.getBalance(pk)) / 1e9);
await show("deployer", loadKey("frontrunner-deployer.json").publicKey);
await show("faucet", loadKey("frontrunner-faucet.json").publicKey);
await show("house", housePda());
const bufs = await base.getProgramAccounts(new (await import("@solana/web3.js")).PublicKey("BPFLoaderUpgradeab1e11111111111111111111111"), { filters: [{ memcmp: { offset: 0, bytes: "2UzHM" } }, { memcmp: { offset: 5, bytes: loadKey("frontrunner-deployer.json").publicKey.toBase58() } }], dataSlice: { offset: 0, length: 0 } }).catch(e => e.message);
console.log("buffers", Array.isArray(bufs) ? bufs.map(b => [b.pubkey.toBase58(), b.account.lamports / 1e9]) : bufs);
