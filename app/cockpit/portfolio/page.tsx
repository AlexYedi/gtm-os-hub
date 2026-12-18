import { redirect } from 'next/navigation'
import Link from 'next/link'
import { isCockpitAuthed } from '@/lib/auth'
import { getCockpitState, getUnitNotes, hasServiceKey, type UnitNote } from '@/lib/sources/cockpit'
import { NoteBox } from '@/components/portfolio/notes'
import { CERT_CRITERIA, CLAY_CERT_TRACKS, CLAY_COURSES } from '@/content/clay/catalog'
import {
  certStepUnitId,
  courseUnitId,
  courseUrl,
  findClayUnit,
  findCourse,
  lessonUnitId,
  lessonUrl,
  CERTIFICATIONS_URL,
} from '@/lib/clay-catalog'
import { ARTIFACT_KINDS } from '@/lib/portfolio-artifact'
import { DEEPER_MODULES, ROLE_LABEL, SYNTHETIC_WORLD_NOTE, type DeeperModule } from '@/content/deeper/modules'
import { deeperUnitLabel, findDeeperUnit, findModule, modulePoints } from '@/lib/deeper'
import {
  startTimerAction,
  stopTimerAction,
  addManualTimeAction,
  setStatusAction,
  submitArtifactAction,
  saveNoteAction,
} from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Cockpit — GTM Portfolio' }

const STATUS_LABEL: Record<string, string> = { not_started: 'Not started', in_progress: 'In progress', done: 'Done' }
const KIND_LABEL: Record<(typeof ARTIFACT_KINDS)[number], string> = {
  note: 'Note',
  build: 'Build',
  eval: 'Test / eval',
  writeup: 'Write-up',
  clay_link: 'Clay link (private)',
}
const fmtMin = (m: number | null | undefined) =>
  m == null ? '—' : m >= 90 ? `${Math.round((m / 60) * 10) / 10}h` : `${Math.round(m)}m`

export default async function CockpitPortfolio({
  searchParams,
}: {
  searchParams: Promise<{ course?: string; module?: string; error?: string; saved?: string }>
}) {
  if (!(await isCockpitAuthed())) redirect('/cockpit/login')

  const noKey = !hasServiceKey()
  const state = await getCockpitState()
  const hoursFor = (id: string) => state?.time_by_unit?.[id] ?? 0
  const statusFor = (id: string) => state?.status_by_unit?.[id]?.status ?? 'not_started'

  // Working set: ?module= (Going Deeper) or ?course=, else the first course with an unfinished lesson.
  // Order is guidance only: any course or module can be opened at any time (GTM-38: never lock).
  const { course: courseParam, module: moduleParam, error, saved } = await searchParams
  const deeperModule: DeeperModule | undefined = moduleParam ? findModule(moduleParam) : undefined
  const course =
    (courseParam ? findCourse(courseParam) : undefined) ??
    CLAY_COURSES.find((c) => c.lessons.some((l) => statusFor(lessonUnitId(l)) !== 'done')) ??
    CLAY_COURSES[0]
  const back = deeperModule ? `/cockpit/portfolio?module=${deeperModule.slug}` : `/cockpit/portfolio?course=${course.slug}`

  const noteIds = deeperModule
    ? deeperModule.units.map((u) => u.id)
    : course.lessons.map((l) => lessonUnitId(l)).concat(CLAY_CERT_TRACKS.flatMap((t) => t.steps.map((s) => certStepUnitId(t, s.id))))
  const notes = await getUnitNotes(noteIds)

  const running = state?.running ?? null
  const runningDeeper = running ? findDeeperUnit(running.unit_id) : undefined
  const runningUnit = running ? (runningDeeper ? { title: deeperUnitLabel(runningDeeper) } : findClayUnit(running.unit_id)) : null
  const pace = state?.clay_pace ?? null

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <header className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-ink-soft">Cockpit · private</p>
        <h1 className="mt-2 text-3xl font-bold">GTM Portfolio</h1>
        <nav className="mt-3 flex gap-3 font-mono text-xs text-ink-soft">
          <Link href="/portfolio" className="hover:text-ink">→ public view</Link>
          <Link href="/cockpit/fde" className="hover:text-ink">→ FDE Track</Link>
          <Link href="/cockpit" className="hover:text-ink">→ cockpit</Link>
        </nav>
      </header>

      {noKey ? (
        <div className="mb-8 rounded-lg border border-pending bg-paper p-4 text-sm">
          <p className="font-semibold text-ink">One step to go live</p>
          <p className="mt-1 text-ink-muted">
            Add <code className="font-mono text-xs">SUPABASE_SERVICE_ROLE_KEY</code> and a{' '}
            <code className="font-mono text-xs">COCKPIT_PASSWORD</code> to{' '}
            <code className="font-mono text-xs">.env.local</code>, then restart. The timer and artifacts write through
            this key.
          </p>
        </div>
      ) : null}

      {error ? (
        <p className="mb-6 rounded-lg border border-pending bg-paper p-3 text-sm text-ink">Not saved: {error}</p>
      ) : saved ? (
        <p className="mb-6 rounded-lg border border-done bg-paper p-3 text-sm text-ink">Saved.</p>
      ) : null}

      {/* Pace vs Clay's stated minutes (cockpit-only, G-04 D8/D9) */}
      <section className="mb-8 rounded-lg border border-edge bg-surface p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-soft">Pace vs Clay&rsquo;s stated minutes</h2>
        {!pace ? (
          <p className="mt-2 font-mono text-xs text-ink-soft">⊘ instrumenting — wired, awaiting first run (needs migration 0007).</p>
        ) : pace.confidence_state === 'cold_start' ? (
          <p className="mt-2 font-mono text-xs text-ink-soft">
            ⊘ calibrating — switches on after 4 completed lessons · {pace.lessons_done}/{pace.lessons_total} done ·{' '}
            {fmtMin(pace.logged_minutes)} logged
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-3 gap-4">
            <Stat label="Ratio" value={pace.pace_ratio != null ? `${pace.pace_ratio}×` : '—'} sub="actual ÷ stated" />
            <Stat label="Logged" value={fmtMin(pace.logged_minutes)} sub={`${pace.lessons_done}/${pace.lessons_total} lessons`} />
            <Stat label="Est. remaining" value={fmtMin(pace.est_remaining_minutes)} sub={pace.confidence_state} />
          </div>
        )}
        <p className="mt-3 font-mono text-[10px] text-ink-soft">
          Where Clay prints a bare number, it is read as minutes{pace ? ` (${pace.unitless_lessons} lessons)` : ''}.
          Building past the lesson raises the ratio; that&rsquo;s expected.
        </p>
      </section>

      {/* Running timer */}
      {running ? (
        <section className="mb-8 rounded-lg border border-progress bg-paper p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-wide text-ink-soft">Timer running</p>
              <p className="mt-0.5 text-sm font-medium">{runningUnit?.title ?? running.unit_id}</p>
              <p className="font-mono text-[11px] text-ink-soft">since {new Date(running.started_at).toLocaleString()}</p>
            </div>
            <form action={stopTimerAction}>
              <button className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-cream hover:bg-accent-dark">Stop</button>
            </form>
          </div>
        </section>
      ) : null}

      {/* Course picker + lessons */}
      <section className="mb-8">
        <nav className="mb-4 flex flex-wrap gap-1 font-mono text-[11px]">
          {CLAY_COURSES.map((c, i) => {
            const done = c.lessons.filter((l) => statusFor(lessonUnitId(l)) === 'done').length
            return (
              <Link
                key={c.slug}
                href={`/cockpit/portfolio?course=${c.slug}`}
                title={`${c.title} · ${done}/${c.lessons.length}`}
                className={`rounded-md border px-2 py-1 ${!deeperModule && c.slug === course.slug ? 'border-accent text-ink' : 'border-edge text-ink-soft hover:text-ink'}`}
              >
                {i + 1}
                {done === c.lessons.length ? ' ✓' : ''}
              </Link>
            )
          })}
          <span className="px-1 py-1 text-ink-soft">· going deeper</span>
          {DEEPER_MODULES.map((m) => {
            const core = m.units.filter((u) => !u.optional)
            const done = core.filter((u) => statusFor(u.id) === 'done').length
            return (
              <Link
                key={m.slug}
                href={`/cockpit/portfolio?module=${m.slug}`}
                title={`Module ${m.number} · ${m.title} · ${done}/${core.length}`}
                className={`rounded-md border px-2 py-1 ${deeperModule?.slug === m.slug ? 'border-accent text-ink' : 'border-edge text-ink-soft hover:text-ink'}`}
              >
                M{m.number}
                {done === core.length ? ' ✓' : ''}
              </Link>
            )
          })}
        </nav>
        {deeperModule ? (
          <DeeperSection
            module={deeperModule}
            statusFor={statusFor}
            hoursFor={hoursFor}
            runningId={running?.unit_id ?? null}
            notesFor={(id) => notes[id] ?? []}
          />
        ) : (
        <>
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold">{course.title}</h2>
          <a href={courseUrl(course)} target="_blank" rel="noopener noreferrer" className="shrink-0 font-mono text-xs text-accent hover:text-accent-dark">
            Open on Clay ↗
          </a>
        </div>
        {course.note ? <p className="mb-3 text-xs text-ink-soft">{course.note}</p> : null}
        <ul className="space-y-2">
          {course.lessons.map((l) => {
            const id = lessonUnitId(l)
            return (
              <UnitRow
                key={id}
                unitId={id}
                title={l.title}
                meta={`${l.minutes ?? '?'}${l.minutesUnitStated ? ' min' : ' (unitless)'} stated · ${STATUS_LABEL[statusFor(id)]} · ${hoursFor(id)}h logged`}
                href={lessonUrl(l)}
                status={statusFor(id)}
                isRunning={running?.unit_id === id}
                notes={notes[id]}
              />
            )
          })}
        </ul>
        </>
        )}
      </section>

      {/* Certification steps */}
      <section className="mb-8">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold">Certifications</h2>
          <a href={CERTIFICATIONS_URL} target="_blank" rel="noopener noreferrer" className="shrink-0 font-mono text-xs text-accent hover:text-accent-dark">
            Open on Clay ↗
          </a>
        </div>
        <p className="mb-3 font-mono text-[11px] text-ink-soft">
          Same bars for every track. Build passes at {CERT_CRITERIA.build.pass}/{CERT_CRITERIA.build.outOf} ({CERT_CRITERIA.build.scoredOn}).
          Interview passes at {CERT_CRITERIA.interview.pass}/{CERT_CRITERIA.interview.outOf} ({CERT_CRITERIA.interview.scoredOn}). Record
          why you made each choice: that is what the interview scores.
        </p>
        <ul className="space-y-2">
          {CLAY_CERT_TRACKS.flatMap((t) =>
            t.steps.map((s) => {
              const id = certStepUnitId(t, s.id)
              return (
                <UnitRow
                  key={id}
                  unitId={id}
                  title={`${t.title}: ${s.title}`}
                  meta={`${STATUS_LABEL[statusFor(id)]} · ${hoursFor(id)}h logged`}
                  status={statusFor(id)}
                  isRunning={running?.unit_id === id}
                notes={notes[id]}
                />
              )
            }),
          )}
        </ul>
      </section>

      {/* Artifact */}
      <section className="rounded-lg border border-edge bg-surface p-5">
        <h2 className="text-lg font-semibold">Add an artifact</h2>
        <form action={submitArtifactAction} className="mt-3 space-y-3">
          <input type="hidden" name="back" value={back} />
          <select name="kind" required defaultValue="" className="w-full rounded-md border border-edge bg-paper px-3 py-2 text-sm">
            <option value="" disabled>
              Kind…
            </option>
            {ARTIFACT_KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </select>
          <fieldset className="rounded-md border border-edge bg-paper p-3">
            <legend className="px-1 font-mono text-[11px] uppercase tracking-wide text-ink-soft">Links to</legend>
            <div className="max-h-56 space-y-1 overflow-y-auto text-sm">
              {deeperModule ? (
                <>
                  <p className="font-medium">Module {deeperModule.number} · {deeperModule.title}</p>
                  {deeperModule.units.map((u) => (
                    <label key={u.id} className="flex items-center gap-2 pl-4 text-ink-muted">
                      <input type="checkbox" name="unitIds" value={u.id} /> {u.title}
                      {u.optional ? <span className="font-mono text-[10px] text-ink-soft">optional</span> : null}
                    </label>
                  ))}
                  {deeperModule.units.flatMap((u) => u.clayUnitIds ?? []).map((id) => {
                    const cu = findClayUnit(id)
                    return cu ? (
                      <label key={id} className="flex items-center gap-2 pl-4 text-ink-muted">
                        <input type="checkbox" name="unitIds" value={id} /> Clay: {cu.title}
                      </label>
                    ) : null
                  })}
                </>
              ) : (
                <>
                  <label className="flex items-center gap-2 font-medium">
                    <input type="checkbox" name="unitIds" value={courseUnitId(course)} /> {course.title} (course)
                  </label>
                  {course.lessons.map((l) => (
                    <label key={l.slug} className="flex items-center gap-2 pl-4 text-ink-muted">
                      <input type="checkbox" name="unitIds" value={lessonUnitId(l)} /> {l.title}
                    </label>
                  ))}
                </>
              )}
              {CLAY_CERT_TRACKS.flatMap((t) =>
                t.steps.map((s) => (
                  <label key={`${t.id}-${s.id}`} className="flex items-center gap-2 text-ink-muted">
                    <input type="checkbox" name="unitIds" value={certStepUnitId(t, s.id)} /> {t.title}: {s.title}
                  </label>
                )),
              )}
            </div>
            <p className="mt-2 font-mono text-[10px] text-ink-soft">The topmost ticked item becomes the primary unit. Switch course or module above to link other units.</p>
          </fieldset>
          <input name="title" placeholder="Title" required className="w-full rounded-md border border-edge bg-paper px-3 py-2 text-sm" />
          <input name="artifactUrl" placeholder="Artifact URL (https — GitHub / Notion / Loom)" className="w-full rounded-md border border-edge bg-paper px-3 py-2 text-sm" />
          <textarea name="body" placeholder="Private notes (never shown publicly)" rows={3} className="w-full rounded-md border border-edge bg-paper px-3 py-2 text-sm" />
          <textarea name="summary" placeholder="Public summary (shown only if published)" rows={2} className="w-full rounded-md border border-edge bg-paper px-3 py-2 text-sm" />
          <label className="flex items-center gap-2 text-sm text-ink-muted">
            <input type="checkbox" name="isPublic" /> Publish on /portfolio
          </label>
          <label className="flex items-start gap-2 rounded-md border border-pending bg-paper p-3 text-sm text-ink">
            <input type="checkbox" name="confirmNoPii" className="mt-0.5" />
            <span>
              Required to publish: the title, summary and link contain <strong>no prospect or employer names</strong> and{' '}
              <strong>no Clay app links</strong>. The scrubber catches emails, phones and LinkedIn URLs, but not names. This
              check is the real control.
            </span>
          </label>
          <button className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-cream hover:bg-accent-dark">Save</button>
        </form>
      </section>
    </main>
  )
}

function UnitRow({
  unitId,
  title,
  meta,
  href,
  status,
  isRunning,
  notes,
}: {
  unitId: string
  title: string
  meta: string
  href?: string
  status: string
  isRunning: boolean
  notes?: UnitNote[]
}) {
  return (
    <li className="rounded-lg border border-edge bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium leading-snug">
            {title}
            {href ? (
              <a href={href} target="_blank" rel="noopener noreferrer" className="ml-2 font-mono text-[11px] text-accent hover:text-accent-dark">
                ↗
              </a>
            ) : null}
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-ink-soft">{meta}</p>
        </div>
        <span
          className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
          style={{
            background:
              status === 'done' ? 'var(--color-done)' : status === 'in_progress' ? 'var(--color-progress)' : 'var(--color-pending)',
          }}
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {!isRunning ? (
          <FormButton action={startTimerAction} unitId={unitId} label="▶ Start" />
        ) : (
          <span className="font-mono text-[11px] text-progress">● running</span>
        )}
        <form action={addManualTimeAction} className="flex items-center gap-1">
          <input type="hidden" name="unitId" value={unitId} />
          <input
            type="number"
            name="minutes"
            min={1}
            placeholder="min"
            className="w-16 rounded-md border border-edge bg-paper px-2 py-1 text-xs outline-none focus:border-accent"
          />
          <button className="rounded-md border border-edge px-2 py-1 text-xs hover:border-accent">+ log</button>
        </form>
        {status !== 'done' ? (
          <FormButton action={setStatusAction} unitId={unitId} extra={{ status: 'done' }} label="✓ Done" />
        ) : (
          <FormButton action={setStatusAction} unitId={unitId} extra={{ status: 'in_progress' }} label="↺ Reopen" />
        )}
      </div>
      <NoteBox unitId={unitId} notes={notes ?? []} action={saveNoteAction} />
    </li>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-wide text-ink-soft">{label}</p>
      <p className="mt-0.5 text-xl font-semibold">{value}</p>
      {sub ? <p className="font-mono text-[10px] text-ink-soft">{sub}</p> : null}
    </div>
  )
}

function FormButton({
  action,
  unitId,
  label,
  extra,
}: {
  action: (formData: FormData) => void | Promise<void>
  unitId: string
  label: string
  extra?: Record<string, string>
}) {
  return (
    <form action={action}>
      <input type="hidden" name="unitId" value={unitId} />
      {extra ? Object.entries(extra).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />) : null}
      <button className="rounded-md border border-edge px-2.5 py-1 text-xs hover:border-accent">{label}</button>
    </form>
  )
}


function DeeperSection({
  module: m,
  statusFor,
  hoursFor,
  runningId,
  notesFor,
}: {
  module: DeeperModule
  statusFor: (id: string) => string
  hoursFor: (id: string) => number
  runningId: string | null
  notesFor: (id: string) => UnitNote[]
}) {
  const clayLinks = m.units.flatMap((u) => (u.clayUnitIds ?? []).map((id) => ({ id, required: true })))
  return (
    <>
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold">
          Module {m.number} · {m.title}
        </h2>
        <span className="shrink-0 font-mono text-[11px] text-ink-soft">{modulePoints(m)} pts</span>
      </div>
      <p className="mb-2 text-sm text-ink-muted">{m.summary}</p>
      <p className="mb-3 font-mono text-[11px] text-ink-soft">{SYNTHETIC_WORLD_NOTE}</p>
      <p className="mb-3 font-mono text-[11px] text-ink-soft">
        Live units: record attempt 1, take one coaching note, redo the weak segment. Rehearse with AI off where the loop bans it.
      </p>
      {clayLinks.length ? (
        <p className="mb-3 font-mono text-[11px] text-ink-soft">
          Uses Clay:{' '}
          {clayLinks.map(({ id, required }, i) => {
            const cu = findClayUnit(id)
            return cu ? (
              <span key={id}>
                {i ? ' · ' : ''}
                <a href={cu.source_url} target="_blank" rel="noopener noreferrer" className="text-accent hover:text-accent-dark">
                  {cu.title}
                </a>
                {required ? '' : ' (optional)'}
              </span>
            ) : null
          })}
        </p>
      ) : null}
      <ul className="space-y-2">
        {m.units.map((u) => (
          <UnitRow
            key={u.id}
            unitId={u.id}
            title={u.title}
            meta={[
              u.produces,
              `c${u.complexity} · ${u.mode} · ${u.roles.length ? u.roles.map((r) => ROLE_LABEL[r]).join(', ') : 'every path'}${u.core ? ' · core' : ''}${u.optional ? ' · optional' : ''}${u.needsData ? ` · ${u.needsData}` : ''}`,
              `${STATUS_LABEL[statusFor(u.id)]} · ${hoursFor(u.id)}h logged`,
            ].join(' — ')}
            status={statusFor(u.id)}
            isRunning={runningId === u.id}
            notes={notesFor(u.id)}
          />
        ))}
      </ul>
    </>
  )
}
