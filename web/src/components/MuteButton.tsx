"use client";
import { useEffect, useState } from "react";
import { sound, wireSound } from "@/audio/sfx";

export function MuteButton() {
  const [m, setM] = useState(false);
  useEffect(() => { wireSound(); setM(sound.isMuted()); }, []);
  return (
    <button
      onClick={() => { sound.setMuted(!m); setM(!m); if (m) sound.play("click"); }}
      className="chip hover:bg-white/15"
      aria-label={m ? "Unmute sound" : "Mute sound"}
      title={m ? "Sound off" : "Sound on"}
    >
      {m ? "🔇" : "🔊"}
    </button>
  );
}
