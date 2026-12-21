"use client";
import confetti from "canvas-confetti";

const colors = ["#c6ff3d", "#2ee6ff", "#ff3d8b", "#ffc83d", "#ffffff"];

export function winBurst() {
  const end = Date.now() + 2200;
  confetti({ particleCount: 160, spread: 90, origin: { y: 0.55 }, colors, scalar: 1.1 });
  (function frame() {
    confetti({ particleCount: 5, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors });
    confetti({ particleCount: 5, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}

export function smallPop(x = 0.5, y = 0.6) {
  confetti({ particleCount: 40, spread: 55, startVelocity: 28, origin: { x, y }, colors, scalar: 0.8 });
}

export function shake(el: HTMLElement | null = typeof document !== "undefined" ? document.body : null) {
  if (!el) return;
  el.classList.remove("fr-shake");
  void el.offsetWidth;
  el.classList.add("fr-shake");
  setTimeout(() => el.classList.remove("fr-shake"), 600);
}
