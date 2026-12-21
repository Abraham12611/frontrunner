import { loadKey, transfer, base, log } from "./lib.mjs";
const d = loadKey("frontrunner-deployer.json"), f = loadKey("frontrunner-faucet.json");
log("faucet", f.publicKey.toBase58(), await base.getBalance(f.publicKey) / 1e9);
if (await base.getBalance(f.publicKey) < 1e9) log("funded", await transfer(d, f.publicKey, 1.5e9));
log("deployer", await base.getBalance(d.publicKey) / 1e9);
