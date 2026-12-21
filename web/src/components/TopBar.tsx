"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <img src="/art/logo-mark.webp" alt="" width={size} height={size} className="drop-shadow-[0_0_12px_rgba(198,255,61,.5)]" />
      <span className="font-display text-lg tracking-wide">
        FRONT<span className="text-volt">RUNNER</span>
      </span>
    </span>
  );
}

export function TopBar() {
  const path = usePathname();
  const [Chip, setChip] = useState<React.ComponentType | null>(null);
  const [Mute, setMute] = useState<React.ComponentType | null>(null);
  useEffect(() => {
    import("./WalletChip").then((m) => setChip(() => m.WalletChip));
    import("./MuteButton").then((m) => setMute(() => m.MuteButton));
  }, []);
  const link = (href: string, label: string) => (
    <Link href={href} className={`px-3 py-1.5 rounded-full text-sm font-semibold transition ${path === href ? "bg-white/10 text-white" : "text-mist hover:text-white"}`}>
      {label}
    </Link>
  );
  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-ink/70 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
        <Link href="/"><Logo /></Link>
        <span className="chip text-volt">devnet</span>
        <nav className="ml-4 hidden items-center gap-1 md:flex">
          {link("/play", "Play")}
          {link("/how", "How it works")}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {Mute && <Mute />}
          {Chip && <Chip />}
        </div>
      </div>
    </header>
  );
}
