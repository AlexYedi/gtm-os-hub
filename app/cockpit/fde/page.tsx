import { redirect } from 'next/navigation'
import Link from 'next/link'
import { isCockpitAuthed } from '@/lib/auth'
import { getCockpitState, getUnitNotes, hasServiceKey } from '@/lib/sources/cockpit'
import { FDE_LAYERS, FDE_ROUTE, type FdeLayer, type FdeSub } from '@/content/fde/pathway'
import { MASTERY, findFdeUnit, findLayer, progressToMastery, subUnitId, fdeUnitLabel } from '@/lib/fde'
import { ARTIFACT_KINDS } from '@/lib/portfolio-artifact'
import { NoteBox } from '@/components/portfolio/notes'
import {
  startTimerAction,
  stopTimerAction,
  addManualTimeAction,
  setMasteryAction,
  saveNoteAction,
  submitArtifactAction,
} from '../portfolio/actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Cockpit — FDE Track' }

const COVER = { covered: 'FDE plan: covered', partial: 'FDE plan: partial', gap: 'FDE plan: gap' } as const

export default async function CockpitFde({
  searchParams,
}: {
  searchParams: Promise<{ layer?: string; view?: string; error?: string; saved?: string }>
}) {
  if (!(await isCockpitAuthed())) redirect('/cockpit/login')
  const noKey = !hasServiceKey()
  const state = await getCockpitState()
  const statusFor = (id: string) => state?.status_by_unit?.[id]
  const mOf = (s: FdeSub) => progressToMastery(statusFor(subUnitId(s)))
  const hoursFor = (id: string) => state?.time_by_unit?.[id] ?? 0

  const { layer: layerParam, view, error, saved } = await searchParams
  const route = view === 'route'
  // Default: the first route phase's first unmastered sub-layer's layer — guidance only, nothing locked.
  const firstOpen = FDE_ROUTE.flatMap((p) => p.ids).map((id) => findFdeUnit(`fde-${id}`)).find((r) => r && mOf(r.sub) < 2)
  const layer: FdeLayer = (layerParam ? findLayer(layerParam) : undefined) ?? firstOpen?.layer ?? FDE_LAYERS[0]
  const back = route ? '/cockpit/fde?view=route' : `/cockpit/fde?layer=${layer.id}`
  const notes = route ? {} : await getUnitNotes(layer.subs.map(subUnitId))

  const all = FDE_LAYERS.flatMap((l) => l.subs)
  const pct = (subs: FdeSub[]) => Math.round((100 * subs.reduce((a, s) => a + mOf(s), 0)) / (subs.length * 3))
  const running = state?.running ?? null
  const runningRef = running ? findFdeUnit(running.unit_id) : undefined

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <header className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-ink-soft">Cockpit · private</p>
        <h1 className="mt-2 text-3xl font-bold">FDE Track · the AI stack</h1>
        <p className="mt-2 text-sm text-ink-muted">
          {pct(all)}% mastery · {all.filter((s) => mOf(s) >= 2).length}/{all.length} sub-layers you can explain · nothing is locked
        </p>
        <nav className="mt-3 flex gap-3 font-mono text-xs text-ink-soft">
          <Link href="/fde" className="hover:text-ink">→ public view</Link>
          <Link href="/cockpit/portfolio" className="hover:text-ink">→ GTM Portfolio</Link>
          <Link href="/cockpit" className="hover:text-ink">→ cockpit</Link>
        </nav>
      </header>

      {noKey ? (
        <p className="mb-6 rounded-lg border border-pending bg-paper p-3 text-sm">
          Add <code className="font-mono text-xs">SUPABASE_SERVICE_ROLE_KEY</code> and <code className="font-mono text-xs">COCKPIT_PASSWORD</code> to write.
        </p>
      ) : null}
      {error ? <p className="mb-6 rounded-lg border border-pending bg-paper p-3 text-sm">Not saved: {error}</p> : saved ? <p className="mb-6 rounded-lg border border-done bg-paper p-3 text-sm">Saved.</p> : null}

      {running ? (
        <section className="mb-8 rounded-lg border border-progress bg-paper p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-wide text-ink-soft">Timer running</p>
              <p className="mt-0.5 text-sm font-medium">{runningRef ? fdeUnitLabel(runningRef) : running.unit_id}</p>
              <p className="font-mono text-[11px] text-ink-soft">since {new Date(running.started_at).toLocaleString()}</p>
            </div>
            <form action={stopTimerAction}>
              <button className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-cream hover:bg-accent-dark">Stop</button>
            </form>
          </div>
        </section>
      ) : null}

      {/* The stack: bottom = silicon, top = market. Each band fills with mastery. */}
      <nav className="mb-6 flex flex-col-reverse gap-1" aria-label="Layers">
        {FDE_LAYERS.map((l) => {
          const p = pct(l.subs)
          const sel = !route && l.id === layer.id
          return (
            <Link
              key={l.id}
              href={`/cockpit/fde?layer=${l.id}`}
              className={`relative overflow-hidden rounded-md border px-3 py-2 text-sm ${sel ? 'border-accent text-ink' : 'border-edge text-ink-soft hover:text-ink'}`}
            >
              <span className="absolute inset-y-0 left-0 bg-paper" style={{ width: `${p}%` }} aria-hidden />
              <span className="relative flex justify-between gap-3">
                <span>
                  <span className="mr-2 font-mono text-[11px]">{l.n}</span>
                  {l.t}
                </span>
                <span className="font-mono text-[11px]">{p}%</span>
              </span>
            </Link>
          )
        })}
      </nav>
      <div className="mb-8 flex gap-2 font-mono text-[11px]">
        <Link href={`/cockpit/fde?layer=${layer.id}`} className={`rounded-md border px-2 py-1 ${!route ? 'border-accent text-ink' : 'border-edge text-ink-soft'}`}>Stack order</Link>
        <Link href="/cockpit/fde?view=route" className={`rounded-md border px-2 py-1 ${route ? 'border-accent text-ink' : 'border-edge text-ink-soft'}`}>My route</Link>
      </div>

      {route ? (
        <section>
          {FDE_ROUTE.map((p) => (
            <div key={p.t} className="mb-6">
              <h2 className="text-lg font-semibold">{p.t}</h2>
              <p className="mb-2 text-sm text-ink-muted">{p.d}</p>
              <ul className="space-y-1">
                {p.ids.map((id) => {
                  const r = findFdeUnit(`fde-${id}`)
                  if (!r) return null
                  return (
                    <li key={id}>
                      <Link href={`/cockpit/fde?layer=${r.layer.id}#fde-${id}`} className="flex justify-between gap-3 rounded-md border border-edge bg-surface px-3 py-2 text-sm hover:border-accent">
                        <span>
                          {r.sub.t} <span className="font-mono text-[11px] text-ink-soft">· {r.layer.t}</span>
                        </span>
                        <span className="font-mono text-[11px] text-ink-soft">{MASTERY[mOf(r.sub)]}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </section>
      ) : (
        <section>
          <h2 className="text-xl font-semibold">
            {layer.n} · {layer.t}
          </h2>
          <p className="mb-4 text-sm text-ink-muted">{layer.why}</p>
          <ul className="space-y-4">
            {layer.subs.map((s) => {
              const id = subUnitId(s)
              const m = mOf(s)
              return (
                <li key={id} id={id} className="rounded-lg border border-edge bg-surface p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold">{s.t}</h3>
                    <span className={`font-mono text-[10px] ${s.fde === 'gap' ? 'text-accent' : 'text-ink-soft'}`} title={s.fdeNote}>
                      {COVER[s.fde]}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-ink-soft">
                    {MASTERY[m]} · {hoursFor(id)}h logged
                  </p>
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink-muted">
                    {s.c.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                  <div className="mt-3 space-y-1">
                    {s.qs.map(([q, a]) => (
                      <details key={q} className="rounded-md border border-edge bg-paper px-3 py-2 text-sm">
                        <summary className="cursor-pointer font-medium">{q}</summary>
                        <p className="mt-1 text-ink-muted">{a}</p>
                      </details>
                    ))}
                  </div>
                  <p className="mt-3 text-sm"><span className="font-mono text-[11px] text-ink-soft">Tools · </span>{s.tools}</p>
                  <p className="mt-1 text-sm"><span className="font-mono text-[11px] text-ink-soft">Pairs with your work · </span>{s.pair}</p>
                  <p className="mt-1 text-sm">
                    <span className="font-mono text-[11px] text-ink-soft">Read · </span>
                    {s.src.map(([t, u], i) => (
                      <span key={u}>
                        {i ? ' · ' : ''}
                        <a href={u} target="_blank" rel="noopener noreferrer" className="text-accent hover:text-accent-dark">{t}</a>
                      </span>
                    ))}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {MASTERY.map((label, i) => (
                      <form key={label} action={setMasteryAction}>
                        <input type="hidden" name="unitId" value={id} />
                        <input type="hidden" name="mastery" value={i} />
                        <button aria-pressed={i === m} className={`rounded-md border px-2.5 py-1 text-xs ${i === m ? 'border-accent bg-paper text-ink' : 'border-edge text-ink-soft hover:border-accent'}`}>
                          {label}
                        </button>
                      </form>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {running?.unit_id === id ? (
                      <span className="font-mono text-[11px] text-progress">● running</span>
                    ) : (
                      <form action={startTimerAction}>
                        <input type="hidden" name="unitId" value={id} />
                        <button className="rounded-md border border-edge px-2.5 py-1 text-xs hover:border-accent">▶ Start</button>
                      </form>
                    )}
                    <form action={addManualTimeAction} className="flex items-center gap-1">
                      <input type="hidden" name="unitId" value={id} />
                      <input type="number" name="minutes" min={1} placeholder="min" className="w-16 rounded-md border border-edge bg-paper px-2 py-1 text-xs" />
                      <button className="rounded-md border border-edge px-2 py-1 text-xs hover:border-accent">+ log</button>
                    </form>
                  </div>
                  <NoteBox unitId={id} notes={notes[id] ?? []} action={saveNoteAction} />
                </li>
              )
            })}
          </ul>

          <section className="mt-8 rounded-lg border border-edge bg-surface p-5">
            <h2 className="text-lg font-semibold">Add an artifact for this layer</h2>
            <form action={submitArtifactAction} className="mt-3 space-y-3">
              <input type="hidden" name="back" value={back} />
              <select name="kind" required defaultValue="" className="w-full rounded-md border border-edge bg-paper px-3 py-2 text-sm">
                <option value="" disabled>Kind…</option>
                {ARTIFACT_KINDS.filter((k) => k !== 'clay_link').map((k) => (
                  <option key={k} value={k}>{k === 'eval' ? 'Test / eval' : k === 'writeup' ? 'Write-up' : k[0].toUpperCase() + k.slice(1)}</option>
                ))}
              </select>
              <fieldset className="rounded-md border border-edge bg-paper p-3 text-sm">
                <legend className="px-1 font-mono text-[11px] text-ink-soft">Links to</legend>
                {layer.subs.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 text-ink-muted">
                    <input type="checkbox" name="unitIds" value={subUnitId(s)} /> {s.t}
                  </label>
                ))}
              </fieldset>
              <input name="title" placeholder="Title" required className="w-full rounded-md border border-edge bg-paper px-3 py-2 text-sm" />
              <input name="artifactUrl" placeholder="Artifact URL (https)" className="w-full rounded-md border border-edge bg-paper px-3 py-2 text-sm" />
              <textarea name="body" placeholder="Private notes (never shown publicly)" rows={3} className="w-full rounded-md border border-edge bg-paper px-3 py-2 text-sm" />
              <textarea name="summary" placeholder="Public summary (shown only if published)" rows={2} className="w-full rounded-md border border-edge bg-paper px-3 py-2 text-sm" />
              <label className="flex items-center gap-2 text-sm text-ink-muted">
                <input type="checkbox" name="isPublic" /> Publish on /fde and /portfolio
              </label>
              <label className="flex items-start gap-2 rounded-md border border-pending bg-paper p-3 text-sm">
                <input type="checkbox" name="confirmNoPii" className="mt-0.5" />
                <span>Required to publish: no prospect or employer names and no Clay app links.</span>
              </label>
              <button className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-cream hover:bg-accent-dark">Save</button>
            </form>
          </section>
        </section>
      )}
    </main>
  )
}
