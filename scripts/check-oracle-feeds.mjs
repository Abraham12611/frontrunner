import { createHash } from "node:crypto";
import { PublicKey } from "@solana/web3.js";
const PROGRAM = new PublicKey("PriCems5tHihc6UDXDjzjeawomAwBduWMGAi8ZUjppd");
const derive = (id) => PublicKey.findProgramAddressSync([Buffer.from("price_feed"), Buffer.from("pyth-lazer"), Buffer.from(String(id))], PROGRAM)[0];
const syms = await (await fetch("https://pyth.dourolabs.app/v1/symbols")).json();
console.error("symbols:", syms.length);
const want = ["SOL","BTC","ETH","BONK","WIF","JUP","PEPE","DOGE","TRUMP","SHIB","PENGU","FARTCOIN","POPCAT","BNB","XRP","AVAX","LINK","SUI","HYPE","PUMP","RAY","JTO","ONDO","TSLA","NVDA","AAPL","COIN","MSTR","AMZN","GOOGL","META","MSFT","HOOD","SPY","QQQ","GLD","XAU","XAG","EURUSD"];
const rows = [];
for (const w of want) {
  const m = syms.filter((s) => (s.symbol||"").toUpperCase().includes(w) && /USD/i.test(s.symbol||"") && (s.state ?? "stable") !== "inactive");
  for (const s of m.slice(0, 3)) rows.push({ q: w, id: s.pyth_lazer_id, symbol: s.symbol, name: s.name, type: s.asset_type, exp: s.exponent, ch: s.min_channel, addr: derive(s.pyth_lazer_id).toBase58() });
}
const ep = "https://devnet-tee.magicblock.app";
const out = [];
for (let i = 0; i < rows.length; i += 25) {
  const part = rows.slice(i, i + 25);
  const r = await (await fetch(ep, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getMultipleAccounts", params: [part.map((p) => p.addr), { encoding: "base64" }] }) })).json();
  part.forEach((p, k) => {
    const v = r.result?.value?.[k];
    if (!v) return out.push({ ...p, live: false });
    const b = Buffer.from(v.data[0], "base64");
    const price = Number(b.readBigInt64LE(73)) * Math.pow(10, p.exp);
    const pubTime = Number(b.readBigInt64LE(73 + 8 + 8 + 4));
    out.push({ ...p, live: true, price, ageS: Math.round(Date.now() / 1000 - pubTime), len: b.length });
  });
}
console.log(JSON.stringify(out, null, 1));