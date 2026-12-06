import Link from 'next/link'
import { getPublicPortfolio } from '@/lib/sources/learning'
import { artifactViews, toProgressMap } from '@/lib/portfolio-view'
import { FDE_LAYERS } from '@/content/fde/pathway'
import { isFdeUnit, subUnitId } from '@/lib/fde'
import { ProgressMeter, StatCard } from '@/components/portfolio/ui'

// ISR — matches /portfolio. Completion and published work only: no time, no pace, no notes.
export const revalidate = 900

export const metadata = {
  title: 'FDE Track — the AI stack, layer by layer',
  description: 'A forward-deployed engineer’s theory track: ten layers of the AI stack, from silicon to market, tracked in public.',
}

const INSTRUMENTING = '⊘ instrumenting — wired, awaiting first run'

export default async function FdePage() {
  const { progress, submissions } = await getPublicPortfolio()
  const pm = toProgressMap(progress)
  const done = (id: string) => {
    const p = pm[id]
    return !!p && p.total > 0 && p.done >= p.total
  }
  const all = FDE_LAYERS.flatMap((l) => l.subs)
  const doneN = all.filter((s) => done(subUnitId(s))).length
  const layersDone = FDE_LAYERS.filter((l) => l.subs.every((s) => done(subUnitId(s)))).length
  const gapsDone = all.filter((s) => s.fde !== 'covered' && done(subUnitId(s))).length
  const gapsTotal = all.filter((s) => s.fde !== 'covered').length
  const artifacts = artifactViews(submissions.filter((s) => s.unitIds.some(isFdeUnit)))

  return (
    <main className="mx-auto max-w-4xl px-6 py-16 md:py-20">
      <header className="mb-10">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-ink-soft">FDE Track · in public</p>
        <h1 className="mt-3 text-4xl font-bold md:text-5xl">The AI stack, layer by layer</h1>
        <p className="mt-4 max-w-prose text-lg leading-relaxed text-ink-muted">
          The theory side of forward-deployed work: ten layers from silicon to market, each broken into the parts I need to
          explain to a buyer and build with. A sub-layer counts as done when I can explain it without notes.
        </p>
        <nav className="mt-6 flex flex-wrap gap-1 rounded-lg border border-edge bg-paper p-1 text-sm">
          <Link href="/" className="rounded-md px-3 py-1.5 text-ink-soft hover:text-ink">The Work, Live</Link>
          <Link href="/system" className="rounded-md px-3 py-1.5 text-ink-soft hover:text-ink">Living System Map</Link>
          <Link href="/signal" className="rounded-md px-3 py-1.5 text-ink-soft hover:text-ink">Signal</Link>
          <Link href="/portfolio" className="rounded-md px-3 py-1.5 text-ink-soft hover:text-ink">GTM Portfolio</Link>
          <span className="rounded-md bg-surface px-3 py-1.5 font-medium text-ink shadow-sm">FDE Track</span>
        </nav>
      </header>

      <section className="mb-12">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Progress</h2>
          <span className="font-mono text-xs text-ink-soft">source: supabase · learning schema</span>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Sub-layers" value={`${doneN}/${all.length}`} sub="can explain" />
          <StatCard label="Layers" value={`${layersDone}/${FDE_LAYERS.length}`} sub="complete" />
          <StatCard label="New ground" value={`${gapsDone}/${gapsTotal}`} sub="beyond my old FDE plan" />
          <StatCard label="Published" value={`${artifacts.length}`} sub="artifacts" />
        </div>
      </section>

      <section className="mb-12">
        <h2 className="mb-1 text-lg font-semibold">The stack</h2>
        <p className="mb-4 font-mono text-xs text-ink-soft">top = market · bottom = silicon</p>
        <ol className="flex flex-col-reverse gap-3">
          {FDE_LAYERS.map((l) => {
            const n = l.subs.filter((s) => done(subUnitId(s))).length
            return (
              <li key={l.id} className="rounded-lg border border-edge bg-surface p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-semibold">
                    <span className="mr-2 font-mono text-xs text-ink-soft">{l.n}</span>
                    {l.t}
                  </h3>
                  <span className="shrink-0 font-mono text-[11px] text-ink-soft">{n}/{l.subs.length}</span>
                </div>
                <p className="mt-1 text-sm text-ink-muted">{l.why}</p>
                <div className="mt-3"><ProgressMeter pct={Math.round((100 * n) / l.subs.length)} /></div>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {l.subs.map((s) => (
                    <li key={s.id} className={`rounded-full border px-2 py-0.5 text-[11px] ${done(subUnitId(s)) ? 'border-done text-ink' : 'border-edge text-ink-soft'}`}>
                      {done(subUnitId(s)) ? '✓ ' : ''}{s.t}
                    </li>
                  ))}
                </ul>
              </li>
            )
          })}
        </ol>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">Published work</h2>
        {artifacts.length === 0 ? (
          <p className="rounded-lg border border-dashed border-edge bg-paper p-5 font-mono text-sm text-ink-soft">{INSTRUMENTING}</p>
        ) : (
          <ul className="space-y-3">
            {artifacts.map((a, i) => (
              <li key={`${a.unitId}-${i}`} className="rounded-lg border border-edge bg-surface p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-base font-semibold leading-snug">{a.title}</h3>
                  <span className="shrink-0 font-mono text-[11px] text-ink-soft">{a.submittedOn}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {a.tags.map((t) => (
                    <span key={t.unitId} className="rounded-full bg-paper px-2 py-0.5 text-[11px] text-ink-muted">{t.label}</span>
                  ))}
                </div>
                {a.summary ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{a.summary}</p> : null}
                {a.artifactUrl ? (
                  <a href={a.artifactUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-mono text-xs text-accent hover:text-accent-dark">view artifact →</a>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="mt-16 border-t border-edge pt-6 font-mono text-xs text-ink-soft">
        Theory track written for my own study · progress and published work read from Supabase through PII-safe views · time,
        notes and pace stay private.
      </footer>
    </main>
  )
}
