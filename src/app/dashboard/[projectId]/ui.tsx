// Small server-rendered building blocks for the project dashboard.

export const pct = (v: number | null) => (v == null ? "—" : `${Math.round(v * 100)}%`);

type Tile = { label: string; value: string; delta: number | null; deltaText: string; higherIsBetter?: boolean; hint: string };

export function StatTile({ label, value, delta, deltaText, higherIsBetter = true, hint }: Tile) {
  const good = delta == null || delta === 0 ? null : delta > 0 === higherIsBetter;
  return (
    <div className="card" title={hint}>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-semibold">{value}</p>
      <p className={`num mt-1 text-xs ${good == null ? "text-muted" : good ? "text-good" : "text-critical"}`}>
        {delta == null ? "No previous data" : `${delta > 0 ? "▲" : delta < 0 ? "▼" : "■"} ${deltaText} vs previous period`}
      </p>
    </div>
  );
}

/** Horizontal bars, one series: magnitude only, so one hue and visible value labels. */
export function Bars({ rows }: { rows: { label: string; value: number; detail: string }[] }) {
  if (!rows.length) return <p className="text-sm text-muted">No runs in this period.</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} title={r.detail} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-3 text-sm">
          <span className="truncate">{r.label}</span>
          <span className="h-2.5 rounded-r bg-[var(--grid)]">
            <span className="block h-full rounded-r" style={{ width: `${r.value * 100}%`, background: "var(--series-1)" }} />
          </span>
          <span className="num text-right">{pct(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}

export function Card({ title, subtitle, children, className = "" }: { title: string; subtitle?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      <h2 className="font-semibold">{title}</h2>
      {subtitle && <p className="mb-4 text-sm text-muted">{subtitle}</p>}
      {children}
    </section>
  );
}
