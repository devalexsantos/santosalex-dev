/**
 * Shared Open Graph card: Noir background, off-white title, beige accents,
 * "~/santosalex" wordmark. Uses next/og's bundled default font (no network).
 */

export const OG_SIZE = { width: 1200, height: 630 };

const C = {
  bg: "#0b0b0c",
  border: "#232326",
  fg: "#ede8df",
  muted: "#a39e95",
  faint: "#8a857c",
  beige: "#d4c3a3",
};

interface OgCardProps {
  /** Mono label above the title, e.g. "NOTES / ARCHITECTURE". */
  eyebrow: string;
  title: string;
  subtitle?: string;
  /** Right side of the footer, e.g. "2026-12-19 · 8 min". */
  meta?: string;
}

export function OgCard({ eyebrow, title, subtitle, meta }: OgCardProps) {
  const titleSize = title.length > 70 ? 56 : title.length > 40 ? 68 : 80;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: C.bg,
        color: C.fg,
        padding: "64px 72px",
        border: `1px solid ${C.border}`,
      }}
    >
      {/* Terminal title bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ width: 14, height: 14, borderRadius: 9999, background: "#3a3a3e" }} />
        ))}
        <div style={{ display: "flex", marginLeft: 18, fontSize: 22, color: C.faint, letterSpacing: 1 }}>
          {eyebrow.toUpperCase()}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 28, maxWidth: 1000 }}>
        <div style={{ display: "flex", fontSize: titleSize, lineHeight: 1.08, letterSpacing: -1.5 }}>
          {title}
        </div>
        {subtitle && (
          <div style={{ display: "flex", fontSize: 28, lineHeight: 1.4, color: C.muted }}>
            {subtitle.length > 160 ? `${subtitle.slice(0, 157)}…` : subtitle}
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: `1px solid ${C.border}`,
          paddingTop: 28,
          fontSize: 24,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span>~/santosalex</span>
          <div style={{ width: 13, height: 26, background: C.beige }} />
        </div>
        {meta && <div style={{ display: "flex", color: C.faint }}>{meta}</div>}
      </div>
    </div>
  );
}
