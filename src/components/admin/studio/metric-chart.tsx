"use client";

import { useState } from "react";

export type ChartPoint = { date: string; value: number };

const W = 320;
const H = 96;
const PAD = { top: 10, right: 10, bottom: 18, left: 10 };
const LINE = "#d6c7a8";

const fmtDay = (key: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", day: "2-digit", month: "short" }).format(new Date(`${key}T00:00:00Z`));
const fmtNum = (n: number) => new Intl.NumberFormat("pt-BR").format(n);

/**
 * One-metric line over time (single series: no legend; the tile title names it).
 * Hover/focus shows a crosshair and the exact value; the table below the
 * charts is the accessible view.
 */
export function MetricChart({ points, label }: { points: ChartPoint[]; label: string }) {
  const [hover, setHover] = useState<number | null>(null);

  if (points.length < 2) {
    return (
      <div className="flex h-24 items-center justify-center text-xs text-white/25">
        {points.length ? "Precisa de 2 coletas para a linha" : "Sem dados"}
      </div>
    );
  }

  const times = points.map((p) => Date.parse(p.date));
  const t0 = times[0];
  const t1 = times[times.length - 1];
  const values = points.map((p) => p.value);
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  if (lo === hi) {
    lo -= 1;
    hi += 1;
  }
  const x = (t: number) => PAD.left + ((t - t0) / (t1 - t0)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * (H - PAD.top - PAD.bottom);
  const xy = points.map((p, i) => [x(times[i]), y(p.value)] as const);
  const path = xy.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`).join(" ");

  function nearest(clientX: number, rect: DOMRect) {
    const sx = ((clientX - rect.left) / rect.width) * W;
    let best = 0;
    for (let i = 1; i < xy.length; i++) if (Math.abs(xy[i][0] - sx) < Math.abs(xy[best][0] - sx)) best = i;
    return best;
  }

  const h = hover !== null ? { p: points[hover], at: xy[hover] } : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-24 w-full touch-none overflow-visible"
        role="img"
        aria-label={`${label}: de ${fmtNum(values[0])} em ${fmtDay(points[0].date)} a ${fmtNum(values[values.length - 1])} em ${fmtDay(points[points.length - 1].date)}`}
        tabIndex={0}
        onPointerMove={(e) => setHover(nearest(e.clientX, e.currentTarget.getBoundingClientRect()))}
        onPointerLeave={() => setHover(null)}
        onFocus={() => setHover(points.length - 1)}
        onBlur={() => setHover(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setHover((i) => Math.max(0, (i ?? points.length - 1) - 1));
          if (e.key === "ArrowRight") setHover((i) => Math.min(points.length - 1, (i ?? 0) + 1));
        }}
      >
        <line x1={PAD.left} x2={W - PAD.right} y1={H - PAD.bottom} y2={H - PAD.bottom} stroke="white" strokeOpacity={0.08} />
        <path d={path} fill="none" stroke={LINE} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {/* End marker + direct label of the latest value */}
        <circle cx={xy[xy.length - 1][0]} cy={xy[xy.length - 1][1]} r={4} fill={LINE} stroke="#111118" strokeWidth={2} />
        <text x={PAD.left} y={H - 4} className="fill-white/30 text-[9px]">
          {fmtDay(points[0].date)}
        </text>
        <text x={W - PAD.right} y={H - 4} textAnchor="end" className="fill-white/30 text-[9px]">
          {fmtDay(points[points.length - 1].date)}
        </text>
        {h && (
          <g pointerEvents="none">
            <line x1={h.at[0]} x2={h.at[0]} y1={PAD.top - 4} y2={H - PAD.bottom} stroke="white" strokeOpacity={0.25} />
            <circle cx={h.at[0]} cy={h.at[1]} r={5} fill={LINE} stroke="#111118" strokeWidth={2} />
          </g>
        )}
      </svg>
      {h && (
        <div
          className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border border-white/10 bg-[#18181f] px-2 py-1 text-[11px] text-white/80 shadow-lg"
          style={{ left: `${(h.at[0] / W) * 100}%` }}
        >
          <span className="text-white/45">{fmtDay(h.p.date)}</span> · <strong className="font-semibold">{fmtNum(h.p.value)}</strong>
        </div>
      )}
    </div>
  );
}
