"use client";

import { useEffect, useRef, useState } from "react";

type Series = { brand: string; points: (number | null)[] };

// Fixed categorical order (dataviz reference palette): slot 1 is always the own brand.
const COLORS = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)"];
const H = 240, PAD = { l: 40, r: 96, t: 12, b: 28 };
const pct = (v: number) => `${Math.round(v * 100)}%`;

export function TrendChart({ days, series }: { days: string[]; series: Series[] }) {
  const [hover, setHover] = useState<number | null>(null);
  // Draw at the container's real pixel width so 12px text stays 12px on any screen.
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(640);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const x = (i: number) => PAD.l + (days.length > 1 ? (i / (days.length - 1)) * (W - PAD.l - PAD.r) : 0);
  const y = (v: number) => PAD.t + (1 - v) * (H - PAD.t - PAD.b);

  const path = (pts: (number | null)[]) =>
    pts.map((v, i) => (v == null ? "" : `${i > 0 && pts[i - 1] != null ? "L" : "M"}${x(i)},${y(v)}`)).join("");

  // End labels at each series' last value, nudged apart so they don't collide.
  const ends = series
    .map((s, idx) => {
      const last = s.points.findLastIndex((v) => v != null);
      return last < 0 ? null : { idx, brand: s.brand, y: y(s.points[last]!) };
    })
    .filter((e) => e !== null)
    .sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 15);

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const i = Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (days.length - 1));
    setHover(Math.min(days.length - 1, Math.max(0, i)));
  };

  return (
    <div>
      <ul className="mb-2 flex flex-wrap gap-4 text-xs text-muted">
        {series.map((s, i) => (
          <li key={s.brand} className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 rounded" style={{ background: COLORS[i] }} />
            {s.brand}
          </li>
        ))}
      </ul>
      <div ref={box} className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img"
          aria-label={`Daily visibility for ${series.map((s) => s.brand).join(", ")}`}>
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <g key={t}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke={t === 0 ? "var(--axis)" : "var(--grid)"} strokeWidth={1} />
              <text x={PAD.l - 6} y={y(t)} dy="0.32em" textAnchor="end" className="num fill-muted text-xs">{pct(t)}</text>
            </g>
          ))}
          {[0, Math.floor((days.length - 1) / 2), days.length - 1].filter((v, i, a) => a.indexOf(v) === i).map((i) => (
            <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="num fill-muted text-xs">{days[i]?.slice(5)}</text>
          ))}
          {hover != null && <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} stroke="var(--axis)" strokeWidth={1} />}
          {series.map((s, i) => (
            <path key={s.brand} d={path(s.points)} fill="none" stroke={COLORS[i]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {hover != null && series.map((s, i) => s.points[hover] != null && (
            <circle key={s.brand} cx={x(hover)} cy={y(s.points[hover]!)} r={4} fill={COLORS[i]} stroke="var(--surface)" strokeWidth={2} />
          ))}
          {ends.map((e) => (
            <text key={e.brand} x={W - PAD.r + 8} y={e.y} dy="0.32em" className="fill-ink text-xs">{e.brand.length > 12 ? `${e.brand.slice(0, 11)}…` : e.brand}</text>
          ))}
        </svg>
        {hover != null && (
          <div className="pointer-events-none absolute top-0 rounded-md border border-line bg-surface px-3 py-2 text-xs shadow-sm"
            style={{ left: `${(x(hover) / W) * 100}%`, transform: hover > days.length / 2 ? "translateX(calc(-100% - 8px))" : "translateX(8px)" }}>
            <p className="mb-1 font-medium">{days[hover]}</p>
            {series.map((s, i) => (
              <p key={s.brand} className="num flex items-center gap-1.5">
                <span className="inline-block size-2 rounded-full" style={{ background: COLORS[i] }} />
                {s.brand}: {s.points[hover] == null ? "no runs" : pct(s.points[hover]!)}
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
