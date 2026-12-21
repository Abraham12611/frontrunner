// Two browsers play a Duel through the UI. Burners are funded from the deployer.
import { chromium } from "playwright-core";
import fs from "node:fs";
import { Keypair, PublicKey } from "@solana/web3.js";
import { loadKey, transfer } from "./lib.mjs";
const URL = process.env.URL || "http://localhost:3000";
const out = "../evidence/ui-duel";
fs.mkdirSync(out, { recursive: true });
const t = () => new Date().toISOString().slice(11, 19);
const deployer = loadKey("frontrunner-deployer.json");

const browser = await chromium.launch({ channel: "msedge", headless: true });
async function player(name) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const kp = Keypair.generate();
  await ctx.addInitScript((sk) => localStorage.setItem("frontrunner-burner-v1", sk), JSON.stringify(Array.from(kp.secretKey)));
  await transfer(deployer, kp.publicKey, 0.1e9);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => console.log(name, "pageerror", e.message.slice(0, 200)));
  return { p, name, shot: (n) => p.screenshot({ path: `${out}/${name}-${n}.png` }) };
}
const A = await player("A"), B = await player("B");
console.log(t(), "funded");
await A.p.goto(`${URL}/play?mode=duel`);
await A.p.getByRole("button", { name: /Create duel link/ }).click();
await A.p.waitForURL(/\/match\//, { timeout: 90_000 });
const link = A.p.url();
console.log(t(), "duel", link);
await A.p.getByText("Waiting for your opponent").waitFor({ timeout: 90_000 });
await A.shot("1-waiting");
await B.p.goto(link);
await B.p.getByRole("button", { name: /Accept the duel/ }).click();
console.log(t(), "B joined");
for (const P of [A, B]) await P.p.getByText("Draft blind").first().waitFor({ timeout: 120_000 });
console.log(t(), "both drafting");
for (const P of [A, B]) {
  await P.p.getByText("Quick pick").click();
  await P.p.getByRole("button", { name: /Lock in/ }).click();
}
await A.p.waitForTimeout(4000);
await A.shot("2-draft"); await B.shot("2-draft");
for (const P of [A, B]) await P.p.getByText("Your legs", { exact: true }).waitFor({ timeout: 60_000 });
await A.p.waitForTimeout(5000);
await A.shot("3-battle");
await A.p.locator("button").filter({ hasText: /LONG|SHORT/ }).first().click();
await A.p.getByRole("button", { name: /CASH OUT/ }).click();
await B.p.locator("button").filter({ hasText: /LONG|SHORT/ }).first().click();
await B.p.getByRole("button", { name: /FLIP/ }).click();
await A.p.waitForTimeout(4000);
await A.shot("4-moves"); await B.shot("4-moves");
for (const P of [A, B]) await P.p.getByText(/YOU WIN|YOU LOSE|TIE/).first().waitFor({ timeout: 380_000 });
await A.p.getByText(/Payout transaction/).waitFor({ timeout: 120_000 }).catch(() => console.log("A no payout link"));
await A.shot("5-result"); await B.shot("5-result");
console.log(t(), "done", link);
await browser.close();
