"use client";
import { Howl, Howler } from "howler";
import { bus } from "@/store/bus";

const SFX: Record<string, { src: string; vol?: number; loop?: boolean }> = {
  click: { src: "/sfx/click3.mp3", vol: 0.5 },
  pop: { src: "/sfx/click1.mp3", vol: 0.5 },
  tick: { src: "/sfx/success1.mp3", vol: 0.35 },
  whoosh: { src: "/sfx/whoosh.mp3", vol: 0.35 },
  ding: { src: "/sfx/ding.mp3", vol: 0.5 },
  pack: { src: "/sfx/pack.wav", vol: 0.7 },
  lock: { src: "/sfx/lock.wav", vol: 0.8 },
  reveal: { src: "/sfx/reveal.wav", vol: 0.8 },
  boost: { src: "/sfx/boost.wav", vol: 0.7 },
  liquidated: { src: "/sfx/liquidated.wav", vol: 0.8 },
  heartbeat: { src: "/sfx/heartbeat.wav", vol: 0.6, loop: true },
  win: { src: "/sfx/win.wav", vol: 0.8 },
  loss: { src: "/sfx/loss.wav", vol: 0.7 },
  buzz: { src: "/sfx/buzz.mp3", vol: 0.4 },
  cash: { src: "/sfx/success3.mp3", vol: 0.6 },
  move: { src: "/sfx/success2.mp3", vol: 0.5 },
  fanfare: { src: "/sfx/fanfare.mp3", vol: 0.5 },
};
const VOICE = ["welcome", "dealing", "thirty", "ten", "locked", "revealed", "go", "leadchange", "liquidated", "final10", "time", "win", "lose", "tie", "rematch"];

const howls = new Map<string, Howl>();
function h(key: string, src: string, vol = 1, loop = false) {
  if (typeof window === "undefined") return null;
  if (!howls.has(key)) howls.set(key, new Howl({ src: [src], volume: vol, loop, preload: true }));
  return howls.get(key)!;
}

let muted = typeof window !== "undefined" ? localStorage.getItem("frontrunner-muted") === "1" : false;
export const sound = {
  play(name: string) {
    if (muted) return;
    const s = SFX[name];
    if (s) h(name, s.src, s.vol, s.loop)?.play();
  },
  stop(name: string) { howls.get(name)?.stop(); },
  say(line: string) {
    if (muted || !VOICE.includes(line)) return;
    h(`v-${line}`, `/announcer/${line}.mp3`, 0.9)?.play();
  },
  isMuted: () => muted,
  setMuted(m: boolean) {
    muted = m;
    Howler.mute(m);
    try { localStorage.setItem("frontrunner-muted", m ? "1" : "0"); } catch {}
  },
};

let wired = false;
export function wireSound() {
  if (wired || typeof window === "undefined") return;
  wired = true;
  Howler.mute(muted);
  bus.on("draft", () => { sound.play("pack"); setTimeout(() => sound.say("thirty"), 900); });
  bus.on("lock", () => { sound.play("lock"); sound.say("locked"); });
  bus.on("reveal", () => { sound.play("reveal"); sound.say("revealed"); setTimeout(() => sound.say("go"), 1600); });
  bus.on("boost", () => sound.play("boost"));
  bus.on("cash", () => sound.play("cash"));
  bus.on("move", () => sound.play("move"));
  bus.on("error", () => sound.play("buzz"));
  bus.on("liquidated", () => { sound.play("liquidated"); sound.say("liquidated"); });
  bus.on("leadchange", () => sound.say("leadchange"));
  bus.on("final10", () => { sound.say("final10"); sound.play("heartbeat"); });
  bus.on("time", () => { sound.stop("heartbeat"); sound.say("time"); });
  bus.on("win", () => { sound.play("win"); setTimeout(() => sound.say("win"), 700); });
  bus.on("loss", () => { sound.play("loss"); setTimeout(() => sound.say("lose"), 500); });
  bus.on("tie", () => { sound.play("ding"); sound.say("tie"); });
  bus.on("ten", () => sound.say("ten"));
  bus.on("tick", () => sound.play("tick"));
  bus.on("deal", () => { sound.play("whoosh"); });
  bus.on("dealing", () => sound.say("dealing"));
  bus.on("welcome", () => sound.say("welcome"));
}
