import { expect, test } from 'bun:test'
import { artifactViews, certViews, courseViews, portfolioInsights, toProgressMap } from './portfolio-view'
import { parseArtifactForm } from './portfolio-artifact'
import { mapProgress, mapSubmission } from './sources/learning'
import { assertPublicSafe } from './public-safety'

// G-04 (GTM-35): the /portfolio view model and the cockpit publish gate. Dependency-free.

const leaf = (unit_id: string, done: boolean) =>
  mapProgress({ unit_id, level: 'subtask', subtasks_total: 1, subtasks_done: done ? 1 : 0, pct_done: done ? 100 : 0 })

test('fresh DB: zero done, catalog totals, nothing invented', () => {
  const i = portfolioInsights(toProgressMap([]), 0)
  expect(i).toEqual({
    lessonsDone: 0, lessonsTotal: 172, coursesComplete: 0, coursesTotal: 17,
    certStepsDone: 0, certStepsTotal: 12, deeperDone: 0, deeperTotal: 16, published: 0,
  })
  expect(courseViews(toProgressMap([]))).toHaveLength(17)
  expect(certViews(toProgressMap([])).map((t) => t.steps.length)).toEqual([4, 4, 4])
})

test('a course is complete only when every lesson is done', () => {
  const ads = [
    'what-is-clay-ads', 'setting-up-clay-ads', 'building-your-first-ad-audience',
    'match-rate-benchmarks-performance', 'maximizing-match-rates', 'exclusion-list-strategy',
  ]
  const partial = toProgressMap(ads.slice(0, 5).map((s) => leaf(`clay-lesson-${s}`, true)))
  expect(portfolioInsights(partial, 0).coursesComplete).toBe(0)
  const full = toProgressMap(ads.map((s) => leaf(`clay-lesson-${s}`, true)))
  const i = portfolioInsights(full, 0)
  expect(i.coursesComplete).toBe(1)
  expect(i.lessonsDone).toBe(6)
  expect(courseViews(full).find((c) => c.slug === 'clay-ads')?.pct).toBe(100)
})

test('cert steps count independently of courses', () => {
  const pm = toProgressMap([leaf('clay-cert-outbound-build', true)])
  expect(portfolioInsights(pm, 0).certStepsDone).toBe(1)
  const outbound = certViews(pm).find((t) => t.unitId === 'clay-cert-outbound')
  expect(outbound?.steps.find((s) => s.unitId === 'clay-cert-outbound-build')?.done).toBe(true)
})

test('an artifact linked to two lessons renders both tags and no Clay app URL', () => {
  const sub = mapSubmission({
    unit_id: 'clay-lesson-build-a-claygent',
    unit_ids: ['clay-lesson-build-a-claygent', 'clay-lesson-use-clay-through-mcp'],
    kind: 'build',
    title: 'Claygent account research',
    public_summary: 'A Claygent that drafts account notes',
    artifact_url: 'https://app.clay.com/workspaces/1/tables/2',
    submitted_on: '2026-12-05',
  })
  const [view] = artifactViews([sub])
  expect(view.tags.map((t) => t.label)).toEqual([
    'Clay 101 · Build a Claygent',
    'Clay 101 · Use Clay Through MCP',
  ])
  expect(view.artifactUrl).toBeNull()
  expect(view.earlierCurriculum).toBe(false)
  expect(() => assertPublicSafe({ submissions: [view] }, 'artifact view')).not.toThrow()
})

test('an artifact linked only to retired v1 units is labelled earlier curriculum', () => {
  const sub = mapSubmission({
    unit_id: 'd3-sde-spine-scaffold', kind: 'project', title: 'Spine scaffold',
    public_summary: null, artifact_url: 'https://github.com/x/y', submitted_on: '2026-07-01',
  })
  const [view] = artifactViews([sub])
  expect(view.earlierCurriculum).toBe(true)
  expect(view.tags).toEqual([])
})

// ── publish gate (server-side) ──────────────────────────────────────────

function form(fields: Record<string, string | string[]>): FormData {
  const fd = new FormData()
  for (const [k, v] of Object.entries(fields)) for (const x of [v].flat()) fd.append(k, x)
  return fd
}
const base = {
  unitIds: ['clay-lesson-build-a-claygent', 'clay-course-clay-101'],
  kind: 'build',
  title: 'A build',
}

test('private artifact needs no confirmation', () => {
  const r = parseArtifactForm(form(base))
  expect(r.ok).toBe(true)
  if (r.ok) expect(r.value.isPublic).toBe(false)
})

test('publishing without the no-PII confirmation is rejected', () => {
  const r = parseArtifactForm(form({ ...base, isPublic: 'on', summary: 'clean' }))
  expect(r.ok).toBe(false)
})

test('publishing a Clay app link is rejected even when confirmed', () => {
  const r = parseArtifactForm(
    form({ ...base, isPublic: 'on', confirmNoPii: 'on', summary: 'clean', artifactUrl: 'https://app.clay.com/w/1' }),
  )
  expect(r.ok).toBe(false)
})

test('publishing requires a public summary', () => {
  expect(parseArtifactForm(form({ ...base, isPublic: 'on', confirmNoPii: 'on' })).ok).toBe(false)
})

test('confirmed publish with a public link passes; primary unit goes first', () => {
  const r = parseArtifactForm(
    form({
      ...base, primaryUnitId: 'clay-course-clay-101', isPublic: 'on', confirmNoPii: 'on',
      summary: 'What I built', artifactUrl: 'https://github.com/x/y',
    }),
  )
  expect(r.ok).toBe(true)
  if (r.ok) expect(r.value.unitIds).toEqual(['clay-course-clay-101', 'clay-lesson-build-a-claygent'])
})

test('unknown units, missing units and bad kinds are rejected', () => {
  expect(parseArtifactForm(form({ ...base, unitIds: ['d3-old-unit'] })).ok).toBe(false)
  expect(parseArtifactForm(form({ ...base, unitIds: [] })).ok).toBe(false)
  expect(parseArtifactForm(form({ ...base, kind: 'capstone' })).ok).toBe(false)
})
