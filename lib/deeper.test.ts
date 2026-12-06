import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DEEPER_MODULES } from '../content/deeper/modules'
import { findClayUnit, isClayUnit } from './clay-catalog'
import { corePoints, findDeeperUnit, isPortfolioUnit, modulePoints, newIds, promotedIds, rolePathPoints } from './deeper'
import { artifactViews, deeperViews, portfolioInsights, toProgressMap } from './portfolio-view'
import { parseArtifactForm } from './portfolio-artifact'
import { mapProgress, mapSubmission } from './sources/learning'

// G-05 (GTM-38): post-Clay modules 4–8, final structure (Alex, 6 Dec 2026). Display order only; nothing locked.

const all = DEEPER_MODULES.flatMap((m) => m.units)
const mod = (n: number) => DEEPER_MODULES.find((m) => m.number === n)!

test('modules 4–8 in order, with the agreed titles', () => {
  expect(DEEPER_MODULES.map((m) => m.number)).toEqual([4, 5, 6, 7, 8])
  expect(mod(8).title).toBe('Stack depth')
})

test('points match the plan: M4 6, M5 23, M6 8, M7 11 (48), M8 24, program 72', () => {
  expect([4, 5, 6, 7, 8].map((n) => modulePoints(mod(n)))).toEqual([6, 23, 8, 11, 24])
  expect(DEEPER_MODULES.reduce((n, m) => n + modulePoints(m), 0)).toBe(72)
})

test('role paths: HV 24, FC 28, growth AM 45; shared core 19', () => {
  expect(rolePathPoints('hv-ae')).toBe(24)
  expect(rolePathPoints('fc-ae')).toBe(28)
  expect(rolePathPoints('growth-am')).toBe(45)
  expect(corePoints()).toBe(19)
})

test('M8 is mandatory for everyone, in priority order, with the two data-dependent units required', () => {
  expect(mod(8).units.map((u) => u.id)).toEqual([
    'd9-tc-design-doc', 'd5-eval-harness', 'd5-ov-gates', 'd10-th-signal-precision',
    'd4-exp-ab-design', 'd4-exp-causal', 'd3-sde-closed-won-icp',
  ])
  for (const u of mod(8).units) expect(u.optional).toBeUndefined()
  expect(mod(8).units.filter((u) => u.needsData).map((u) => u.id)).toEqual(['d4-exp-causal', 'd3-sde-closed-won-icp'])
})

test('exactly 4 build units in M4–M7; everything else there is live', () => {
  const builds = DEEPER_MODULES.filter((m) => m.number < 8).flatMap((m) => m.units).filter((u) => u.mode === 'build')
  expect(builds.map((u) => u.id).sort()).toEqual(['d3-sde-explainable', 'd3-sde-identity', 'd7-health', 'm7-plg-usage-queue'])
})

test('ids unique, never clay-prefixed, resolvable; win/loss is the only optional unit', () => {
  expect(new Set(all.map((u) => u.id)).size).toBe(all.length)
  for (const u of all) {
    expect(isClayUnit(u.id)).toBe(false)
    expect(isPortfolioUnit(u.id)).toBe(true)
  }
  expect(all.filter((u) => u.optional).map((u) => u.id)).toEqual(['d7-winloss'])
})

test('interview-prep units stay out (they move with D10 to the job-search system)', () => {
  for (const id of ['d10-cr-number', 'd10-cr-why-commercial', 'd10-cl-90day', 'd10-rd-commercial']) {
    expect(findDeeperUnit(id)).toBeUndefined()
  }
})

test('migration 0008 un-retires exactly the promoted ids and inserts exactly the new ones', () => {
  const sql = readFileSync(join(import.meta.dir, '..', 'supabase', 'migrations', '0008_going_deeper.sql'), 'utf8')
  const update = sql.slice(sql.indexOf('update learning.curriculum_unit'), sql.indexOf('insert into'))
  const updated = [...update.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1])
  expect(updated.sort()).toEqual(promotedIds().sort())
  expect(newIds().sort()).toEqual(['m5-commercial-close', 'm5-pipeline-forecast', 'm7-plg-usage-queue', 'm7-plg-user-to-buyer'])
  for (const id of newIds()) expect(sql).toContain(`('${id}'`)
})

test('Clay links on post-Clay units resolve to real catalog units', () => {
  for (const id of all.flatMap((u) => u.clayUnitIds ?? [])) expect(findClayUnit(id)).toBeDefined()
})

test('nothing locked: post-Clay progress counts with zero Clay progress; optional excluded from totals', () => {
  expect(deeperViews(toProgressMap([])).reduce((n, m) => n + m.units.length, 0)).toBe(all.length)
  expect(portfolioInsights(toProgressMap([]), 0)).toMatchObject({ deeperDone: 0, deeperTotal: all.length - 1 })
  const leaf = (unit_id: string) => mapProgress({ unit_id, level: 'subtask', subtasks_total: 1, subtasks_done: 1, pct_done: 100 })
  const pm = toProgressMap([leaf('d5-eval-harness'), leaf('d7-winloss')])
  expect(portfolioInsights(pm, 0)).toMatchObject({ deeperDone: 1, lessonsDone: 0 })
})

test('an artifact on a promoted unit is tagged by module, not "earlier curriculum"', () => {
  const [view] = artifactViews([
    mapSubmission({
      unit_id: 'd7-msp', unit_ids: ['d7-msp', 'clay-course-crm-enrichment'], kind: 'writeup',
      title: 'Success plan', public_summary: 'x', artifact_url: null, submitted_on: '2026-12-06',
    }),
  ])
  expect(view.earlierCurriculum).toBe(false)
  expect(view.tags.map((t) => t.label)).toEqual(['Module 6 · Handoff and success plan', 'CRM Enrichment'])
})

test('the cockpit form accepts post-Clay units and still rejects units outside the plan', () => {
  const fd = (ids: string[]) => {
    const f = new FormData()
    for (const id of ids) f.append('unitIds', id)
    f.append('kind', 'build')
    f.append('title', 'x')
    return f
  }
  expect(parseArtifactForm(fd(['m5-pipeline-forecast'])).ok).toBe(true)
  expect(parseArtifactForm(fd(['d3-act-pipeline-agent'])).ok).toBe(false)
})

test('D10 split: the 9 Hub D10 ids are each a unit in the plan or folded into one', () => {
  const { HUB_D10_IDS, FOLDED_INTO } = require('../content/deeper/modules')
  expect(HUB_D10_IDS).toHaveLength(9)
  for (const id of HUB_D10_IDS) {
    const folded = FOLDED_INTO[id]
    expect(findDeeperUnit(id) ?? (folded ? findDeeperUnit(folded) : undefined)).toBeDefined()
  }
})
