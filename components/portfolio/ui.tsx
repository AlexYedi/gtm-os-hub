export function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-edge bg-surface p-4">
      <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-ink-soft">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-ink">{value}</p>
      {sub ? <p className="mt-0.5 text-xs text-ink-soft">{sub}</p> : null}
    </div>
  )
}

export function ProgressMeter({ pct }: { pct: number }) {
  const color = pct >= 100 ? 'var(--color-done)' : pct > 0 ? 'var(--color-progress)' : 'var(--color-pending)'
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-paper" aria-hidden>
      <div className="h-full rounded-full" style={{ width: `${Math.max(pct, 2)}%`, background: color }} />
    </div>
  )
}
