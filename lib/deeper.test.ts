import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DEEPER_MODULES } from '../content/deeper/modules'
import { findClayUnit, isClayUnit } from './clay-catalog'
import { findDeeperUnit, isPortfolioUnit, newIds, promotedIds } from './deeper'
import { artifactViews, deeperViews, portfolioInsights, toProgressMap } from './portfolio-view'
import { parseArtifactForm } from './portfolio-artifact'
import { mapProgress, mapSubmission } from './sources/learning'

// G-05 (GTM-38): Going Deeper modules 4–7. Display order only; nothing is locked.

const all = DEEPER_MODULES.flatMap((m) => m.units)

test('four modules, numbered 4–7, in order', () => {
  expect(DEEPER_MODULES.map((m) => m.number)).toEqual([4, 5, 6, 7])
})

test('unit ids are unique, never clay-prefixed, and resolve', () => {
  expect(new Set(all.map((u) => u.id)).size).toBe(all.length)
  for (const u of all) {
    expect(isClayUnit(u.id)).toBe(false)
    expect(findDeeperUnit(u.id)?.unit).toBe(u)
    expect(isPortfolioUnit(u.id)).toBe(true)
  }
})

test('the panel set: 16 core units, 4 optional, 2 new; pipeline agent is optional in Module 7', () => {
  expect(all.filter((u) => !u.optional)).toHaveLength(16)
  expect(all.filter((u) => u.optional)).toHaveLength(4)
  expect(newIds()).toEqual(['m7-plg-usage-queue', 'm7-plg-user-to-buyer'])
  const pa = findDeeperUnit('d3-act-pipeline-agent')
  expect(pa?.module.number).toBe(7)
  expect(pa?.unit.optional).toBe(true)
  expect(pa?.unit.archetype).toBe('high-velocity')
  expect(findDeeperUnit('d3-act-warm-crm')?.module.number).toBe(4)
  expect(findDeeperUnit('d3-sde-identity')).toBeUndefined() // cut by the panel
})

test('migration 0008 un-retires exactly the promoted ids and inserts exactly the new ones', () => {
  const sql = readFileSync(join(import.meta.dir, '..', 'supabase', 'migrations', '0008_going_deeper.sql'), 'utf8')
  const update = sql.slice(sql.indexOf('update learning.curriculum_unit'), sql.indexOf('insert into'))
  const updated = [...update.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]).filter((id) => id !== 'null')
  expect(updated.sort()).toEqual(promotedIds().sort())
  for (const id of newIds()) expect(sql).toContain(`('${id}'`)
})

test('Module 7 Clay links resolve to real catalog units', () => {
  const m7 = DEEPER_MODULES.find((m) => m.number === 7)!
  for (const id of [...m7.clayUnitIds!.required, ...m7.clayUnitIds!.optional]) expect(findClayUnit(id)).toBeDefined()
})

test('fresh DB: 0/16 core, every unit visible (no locking), optional excluded from totals', () => {
  const views = deeperViews(toProgressMap([]))
  expect(views.reduce((n, m) => n + m.units.length, 0)).toBe(20)
  expect(portfolioInsights(toProgressMap([]), 0)).toMatchObject({ deeperDone: 0, deeperTotal: 16 })
  const pm = toProgressMap([
    mapProgress({ unit_id: 'd3-act-pipeline-agent', level: 'subtask', subtasks_total: 1, subtasks_done: 1, pct_done: 100 }),
    mapProgress({ unit_id: 'd7-msp', level: 'subtask', subtasks_total: 1, subtasks_done: 1, pct_done: 100 }),
  ])
  // Module 7 work can be done before any Clay progress — and optional work doesn't inflate the total.
  expect(portfolioInsights(pm, 0)).toMatchObject({ deeperDone: 1, deeperTotal: 16, lessonsDone: 0 })
})

test('an artifact linked to a promoted unit is tagged with its module, not "earlier curriculum"', () => {
  const [view] = artifactViews([
    mapSubmission({
      unit_id: 'd7-msp', unit_ids: ['d7-msp', 'clay-course-crm-enrichment'], kind: 'writeup',
      title: 'Mutual plan', public_summary: 'x', artifact_url: null, submitted_on: '2026-12-06',
    }),
  ])
  expect(view.earlierCurriculum).toBe(false)
  expect(view.tags.map((t) => t.label)).toEqual(['Module 7 · Expansion discovery and mutual plan', 'CRM Enrichment'])
})

test('the cockpit form accepts Going Deeper units; still rejects retired v1 units', () => {
  const fd = (ids: string[]) => {
    const f = new FormData()
    for (const id of ids) f.append('unitIds', id)
    f.append('kind', 'build')
    f.append('title', 'x')
    return f
  }
  expect(parseArtifactForm(fd(['m7-plg-usage-queue'])).ok).toBe(true)
  expect(parseArtifactForm(fd(['d3-sde-identity'])).ok).toBe(false)
})
