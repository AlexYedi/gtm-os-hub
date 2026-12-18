import Link from 'next/link'
import { getPublicPortfolio } from '@/lib/sources/learning'
import { artifactViews, certViews, courseViews, deeperViews, portfolioInsights, toProgressMap } from '@/lib/portfolio-view'
import { CERTIFICATIONS_URL } from '@/lib/clay-catalog'
import { CATALOG_VERIFIED_ON, CERT_CRITERIA, CLAY_UNIVERSITY_URL } from '@/content/clay/catalog'
import { ProgressMeter, StatCard } from '@/components/portfolio/ui'
import { ROLE_LABEL, SYNTHETIC_WORLD_NOTE } from '@/content/deeper/modules'

// ISR — render never blocks on the database.
export const revalidate = 900

export const metadata = {
  title: 'GTM Portfolio — progress and output on Clay University',
  description:
    'Progress through Clay University’s courses and certifications, and the notes, builds and write-ups made along the way.',
}

const INSTRUMENTING = '⊘ instrumenting — wired, awaiting first run'
const LEVEL_LABEL = { beginner: 'Beginner', intermediate: 'Intermediate' } as const

export default async function PortfolioPage() {
  const { progress, submissions } = await getPublicPortfolio()
  const pm = toProgressMap(progress)
  const insights = portfolioInsights(pm, submissions.length)
  const courses = courseViews(pm)
  const certs = certViews(pm)
  const artifacts = artifactViews(submissions)
  const deeper = deeperViews(pm)

  return (
    <main className="mx-auto max-w-4xl px-6 py-16 md:py-20">
      <header className="mb-10">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-ink-soft">GTM Portfolio · in public</p>
        <h1 className="mt-3 text-4xl font-bold md:text-5xl">The work behind the coursework</h1>
        <p className="mt-4 max-w-prose text-lg leading-relaxed text-ink-muted">
          I&rsquo;m working through{' '}
          <a href={CLAY_UNIVERSITY_URL} target="_blank" rel="noopener noreferrer" className="text-accent hover:text-accent-dark">
            Clay University
          </a>
          . The courses and certifications are Clay&rsquo;s; this page tracks my progress through them and shows what I
          built along the way: notes, builds, tests and write-ups. Only work I&rsquo;ve chosen to publish appears here.
        </p>
        <nav className="mt-6 flex gap-1 rounded-lg border border-edge bg-paper p-1 text-sm">
          <Link href="/" className="rounded-md px-3 py-1.5 text-ink-soft hover:text-ink">
            The Work, Live
          </Link>
          <Link href="/system" className="rounded-md px-3 py-1.5 text-ink-soft hover:text-ink">
            Living System Map
          </Link>
          <Link href="/signal" className="rounded-md px-3 py-1.5 text-ink-soft hover:text-ink">
            Signal
          </Link>
          <span className="rounded-md bg-surface px-3 py-1.5 font-medium text-ink shadow-sm">GTM Portfolio</span>
          <Link href="/fde" className="rounded-md px-3 py-1.5 text-ink-soft hover:text-ink">
            FDE Track
          </Link>
        </nav>
      </header>

      {/* Completion only — pace stays private (G-04 D9) */}
      <section className="mb-12">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Progress</h2>
          <span className="font-mono text-xs text-ink-soft">source: supabase · learning schema</span>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <StatCard label="Lessons" value={`${insights.lessonsDone}/${insights.lessonsTotal}`} sub="done" />
          <StatCard label="Courses" value={`${insights.coursesComplete}/${insights.coursesTotal}`} sub="complete" />
          <StatCard label="Certification" value={`${insights.certStepsDone}/${insights.certStepsTotal}`} sub="steps done" />
          <StatCard label="Going deeper" value={`${insights.deeperDone}/${insights.deeperTotal}`} sub="units, M4–M8" />
          <StatCard label="Published" value={`${insights.published}`} sub="artifacts" />
        </div>
      </section>

      {/* Published work */}
      <section className="mb-12">
        <h2 className="mb-4 text-lg font-semibold">Published work</h2>
        {artifacts.length === 0 ? (
          <p className="rounded-lg border border-dashed border-edge bg-paper p-5 font-mono text-sm text-ink-soft">
            {INSTRUMENTING}
          </p>
        ) : (
          <ul className="space-y-3">
            {artifacts.map((a, i) => (
              <li key={`${a.unitId}-${i}`} className="rounded-lg border border-edge bg-surface p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-base font-semibold leading-snug">{a.title}</h3>
                  <span className="shrink-0 font-mono text-[11px] text-ink-soft">{a.submittedOn}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <span className="rounded-full border border-edge px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-soft">
                    {a.kind.replace('_', ' ')}
                  </span>
                  {a.earlierCurriculum ? (
                    <span className="rounded-full border border-edge px-2 py-0.5 font-mono text-[10px] text-ink-soft">
                      earlier curriculum
                    </span>
                  ) : (
                    a.tags.map((t) => (
                      <span key={t.unitId} className="rounded-full bg-paper px-2 py-0.5 text-[11px] text-ink-muted">
                        {t.label}
                      </span>
                    ))
                  )}
                </div>
                {a.summary ? <p className="mt-2 text-sm leading-relaxed text-ink-muted">{a.summary}</p> : null}
                {a.artifactUrl ? (
                  <a
                    href={a.artifactUrl}
                    className="mt-2 inline-block font-mono text-xs text-accent hover:text-accent-dark"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    view artifact →
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Certifications */}
      <section className="mb-12">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">
            Certifications <span className="font-mono text-xs font-normal text-ink-soft">· in the order I&rsquo;m taking them</span>
          </h2>
          <a href={CERTIFICATIONS_URL} target="_blank" rel="noopener noreferrer" className="font-mono text-xs text-accent hover:text-accent-dark">
            Clay ↗
          </a>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {certs.map((t) => (
            <div key={t.unitId} className="rounded-lg border border-edge bg-surface p-4">
              <h3 className="text-sm font-semibold">{t.title}</h3>
              <ol className="mt-3 space-y-1.5">
                {t.steps.map((s) => (
                  <li key={s.unitId} className="flex items-center gap-2 text-sm text-ink-muted">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ background: s.done ? 'var(--color-done)' : 'var(--color-pending)' }}
                      aria-hidden
                    />
                    {s.title}
                    {s.done ? <span className="sr-only">(done)</span> : null}
                  </li>
                ))}
              </ol>
              <p className="mt-3 font-mono text-[10px] text-ink-soft">
                pass: build {CERT_CRITERIA.build.pass}/{CERT_CRITERIA.build.outOf} · interview {CERT_CRITERIA.interview.pass}/
                {CERT_CRITERIA.interview.outOf}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Courses */}
      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Courses</h2>
          <span className="font-mono text-xs text-ink-soft">{courses.length} courses · Clay&rsquo;s order</span>
        </div>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {courses.map((c) => (
            <li key={c.unitId} className="rounded-lg border border-edge bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-semibold leading-snug">{c.title}</h3>
                <a
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 font-mono text-[11px] text-accent hover:text-accent-dark"
                >
                  Clay ↗
                </a>
              </div>
              <div className="mb-1.5 mt-3 flex items-center justify-between font-mono text-[11px] text-ink-soft">
                <span>{LEVEL_LABEL[c.level]}</span>
                <span>
                  {c.done}/{c.total} lessons
                </span>
              </div>
              <ProgressMeter pct={c.pct} />
            </li>
          ))}
        </ul>
      </section>

      {/* Going deeper — Alex's own build briefs after the certifications (G-05). Listed in order; nothing is locked. */}
      <section className="mt-12">
        <div className="mb-1 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Going deeper</h2>
          <span className="font-mono text-xs text-ink-soft">modules 4–8 · my own work</span>
        </div>
        <p className="mb-4 max-w-prose text-sm text-ink-muted">
          Clay teaches the platform. These modules go further: the real AE and growth-AM motions, how the modern stack changes
          them, and the systems work that makes them trustworthy. They are my own work, not Clay coursework.
        </p>
        <p className="mb-4 max-w-prose font-mono text-[11px] text-ink-soft">{SYNTHETIC_WORLD_NOTE}</p>
        <div className="space-y-3">
          {deeper.map((m) => (
            <div key={m.slug} className="rounded-lg border border-edge bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-semibold leading-snug">
                  <span className="mr-2 font-mono text-xs text-ink-soft">M{m.number}</span>
                  {m.title}
                </h3>
                <span className="shrink-0 font-mono text-[11px] text-ink-soft">
                  {m.done}/{m.total}
                </span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">{m.summary}</p>
              <ul className="mt-3 space-y-1.5">
                {m.units.map((u) => (
                  <li key={u.unitId} className="flex items-start gap-2 text-sm text-ink-muted">
                    <span
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                      style={{ background: u.done ? 'var(--color-done)' : 'var(--color-pending)' }}
                      aria-hidden
                    />
                    <span>
                      {u.title}
                      {u.done ? <span className="sr-only"> (done)</span> : null}
                      <span className="ml-2 font-mono text-[10px] text-ink-soft">
                        {u.mode}
                        {u.roles.length ? ` · ${u.roles.map((r) => ROLE_LABEL[r]).join(', ')}` : ' · every path'}
                        {u.optional ? ' · optional' : ''}
                        {u.needsData ? ' · needs real data' : ''}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-16 border-t border-edge pt-6 font-mono text-xs text-ink-soft">
        Coursework by Clay University · catalog references checked {CATALOG_VERIFIED_ON} · progress and published work read from
        Supabase through PII-safe views · time and pace stay private.
      </footer>
    </main>
  )
}
