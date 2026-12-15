// Touge101, the clean logo: built from the in-game FREE ROAM badge (index.html #freeroam).
// TOUGE in outlined paper letters on a cut red tag with 101 in ink, then an ink strip with
// a small red 峠 (tōge, mountain pass) and MOUNTAIN PASS. `scale` sizes it (1 = the HUD's size).
// Fonts: Anton and Noto Sans JP from Google Fonts.

import { cn } from "@/lib/utils";
import type { CSSProperties } from "react";

const RED = "#e0141f";
const INK = "#0d0b0b";
const PAPER = "#fbf7f0";
const FONTS = "https://fonts.googleapis.com/css2?family=Anton&family=Noto+Sans+JP:wght@900&display=block";

const s: Record<string, CSSProperties> = {
  logo: { display: "inline-block", transform: "rotate(-4deg)", textAlign: "right", padding: "10px 14px 14px",
    fontFamily: "Anton, Impact, 'Arial Black', sans-serif", color: PAPER },
  tag: { display: "inline-flex", alignItems: "baseline", gap: 8, padding: "4px 22px 6px 14px", background: RED,
    clipPath: "polygon(0 6%, 100% 0, 94% 100%, 3% 92%)" },
  big: { fontWeight: 400, fontSize: 46, lineHeight: 1, WebkitTextStroke: `3px ${INK}`, paintOrder: "stroke fill",
    textShadow: `4px 4px 0 ${INK}` },
  num: { fontSize: 30, lineHeight: 1, color: INK },
  strip: { display: "block", width: "max-content", margin: "1px 22px 0 auto", padding: "3px 14px 2px 10px", background: INK,
    fontSize: 14, letterSpacing: ".08em", transform: "skewX(-12deg)", boxShadow: `4px 4px 0 ${PAPER}` },
  kanji: { font: "900 12px 'Noto Sans JP', sans-serif", color: RED, marginRight: 8 },
};

export const Component = ({ className, scale = 3 }: { className?: string; scale?: number }) => (
  <div className={cn("inline-block select-none", className)} style={{ zoom: scale }} role="img" aria-label="Touge101">
    <link rel="stylesheet" href={FONTS} />
    <div style={s.logo}>
      <div style={s.tag}>
        <b style={s.big}>TOUGE</b>
        <span style={s.num}>101</span>
      </div>
      <span style={s.strip}>
        <small style={s.kanji}>峠</small>MOUNTAIN PASS
      </span>
    </div>
  </div>
);
