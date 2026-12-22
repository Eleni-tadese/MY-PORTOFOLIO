import type { VisitorStats } from "@/lib/stats";

const shortDay = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" });

function Tile({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-surface p-5">
      <p className="eyebrow text-subtle">{label}</p>
      <p className="display mt-2 text-4xl tabular-nums">{value.toLocaleString("en")}</p>
    </div>
  );
}

function Ranked({ title, rows, empty }: { title: string; rows: { label: string; count: number }[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="bg-surface p-5">
      <h3 className="eyebrow text-subtle">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-subtle">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {rows.map((r) => (
            <li key={r.label} className="text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <span className="truncate text-fg">{r.label}</span>
                <span className="tabular-nums text-muted">{r.count.toLocaleString("en")}</span>
              </div>
              <div aria-hidden className="mt-1 h-0.5 bg-border">
                <div className="h-full bg-muted" style={{ width: `${(r.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Visitor numbers on the admin overview: headline counts, a day-by-day chart, top pages and sources. */
export default function VisitorsPanel({ stats, pageNames }: { stats: VisitorStats | null; pageNames: Record<string, string> }) {
  if (!stats) {
    return <p className="border border-dashed border-border-strong p-5 text-sm text-muted">Visitor numbers are not available right now.</p>;
  }
  const max = Math.max(1, ...stats.days.map((d) => d.visitors));
  const first = stats.days[0];
  const last = stats.days[stats.days.length - 1];

  return (
    <div className="grid gap-px border border-border bg-border">
      <div className="grid gap-px sm:grid-cols-3">
        <Tile label="Visitors, last 7 days" value={stats.visitors7} />
        <Tile label="Visitors, last 30 days" value={stats.visitors30} />
        <Tile label="Page views, last 30 days" value={stats.views30} />
      </div>

      <figure className="bg-surface p-5">
        <figcaption className="eyebrow text-subtle">Visitors per day</figcaption>
        {stats.visitors30 === 0 ? (
          <p className="mt-3 text-sm text-subtle">
            No visits counted yet. Counting starts from the day this was added; your own visits while signed in are left out.
          </p>
        ) : (
          <>
            <div className="mt-4 flex items-start gap-3">
              <span className="w-6 text-right text-xs tabular-nums text-subtle">{max}</span>
              <div className="flex h-32 flex-1 items-end gap-0.5 border-b border-border-strong" role="img" aria-label={`Visitors per day from ${shortDay(first.day)} to ${shortDay(last.day)}; the table below has the numbers.`}>
                {stats.days.map((d) => (
                  <div key={d.day} tabIndex={0} className="group relative flex h-full flex-1 items-end outline-none">
                    <div
                      className="w-full bg-muted transition-colors group-hover:bg-lime group-focus:bg-lime"
                      style={{ height: d.visitors ? `max(2px, ${(d.visitors / max) * 100}%)` : 0 }}
                    />
                    <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap border border-border-strong bg-bg px-2 py-1 text-xs text-fg group-hover:block group-focus:block">
                      {shortDay(d.day)}: {d.visitors} visitor{d.visitors === 1 ? "" : "s"}, {d.views} view{d.views === 1 ? "" : "s"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="ml-9 mt-1.5 flex justify-between text-xs text-subtle">
              <span>{shortDay(first.day)}</span>
              <span>{shortDay(last.day)}</span>
            </div>
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer text-muted hover:text-lime">Show as a table</summary>
              <table className="mt-3 w-full max-w-sm text-left tabular-nums">
                <thead className="text-xs text-subtle">
                  <tr>
                    <th className="py-1 font-normal">Day</th>
                    <th className="py-1 font-normal">Visitors</th>
                    <th className="py-1 font-normal">Views</th>
                  </tr>
                </thead>
                <tbody>
                  {[...stats.days].reverse().filter((d) => d.views > 0).map((d) => (
                    <tr key={d.day} className="border-t border-border">
                      <td className="py-1">{shortDay(d.day)}</td>
                      <td className="py-1">{d.visitors}</td>
                      <td className="py-1">{d.views}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
      </figure>

      <div className="grid gap-px sm:grid-cols-2">
        <Ranked
          title="Most viewed, last 30 days"
          rows={stats.pages.map((p) => ({ label: pageNames[p.key] ?? p.key, count: p.count }))}
          empty="Nothing yet."
        />
        <Ranked
          title="Where visitors came from"
          rows={stats.sources.map((s) => ({ label: s.key === "direct" ? "Typed or pasted link" : s.key, count: s.count }))}
          empty="Nothing yet."
        />
      </div>
    </div>
  );
}
