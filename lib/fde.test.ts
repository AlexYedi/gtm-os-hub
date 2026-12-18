import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { FDE_LAYERS, FDE_ROUTE } from '../content/fde/pathway'
import { FDE_AREA, findFdeUnit, flattenFde, isFdeUnit, layerUnitId, masteryToProgress, progressToMastery, subUnitId, type Mastery } from './fde'
import { isPortfolioUnit } from './deeper'
import { isClayUnit } from './clay-catalog'
import { artifactViews } from './portfolio-view'
import { parseArtifactForm } from './portfolio-artifact'
import { mapSubmission } from './sources/learning'
import { buildFdeUpsertSql } from '../scripts/sync-curriculum'

// G-06 (GTM-39): FDE track — the AI stack as a theory track. Display order only; nothing locked.

const subs = FDE_LAYERS.flatMap((l) => l.subs)
const rows = flattenFde()

test('10 layers numbered 1–10, 37 sub-layers', () => {
  expect(FDE_LAYERS.map((l) => l.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  expect(subs).toHaveLength(37)
})

test('unit ids are unique, fde-prefixed, and never collide with Clay or post-Clay units', () => {
  const ids = rows.map((r) => r.unit_id)
  expect(new Set(ids).size).toBe(ids.length)
  for (const id of ids) {
    expect(id.startsWith('fde-')).toBe(true)
    expect(isClayUnit(id)).toBe(false)
  }
  for (const s of subs) expect(isFdeUnit(subUnitId(s))).toBe(true)
})

test('flattened rows: one area, a module per layer, a subtask per sub-layer, parents first', () => {
  expect(rows.filter((r) => r.level === 'area').map((r) => r.unit_id)).toEqual([FDE_AREA])
  expect(rows.filter((r) => r.level === 'module')).toHaveLength(10)
  expect(rows.filter((r) => r.level === 'subtask')).toHaveLength(37)
  const seen = new Set<string>()
  for (const r of rows) {
    if (r.parent_id) expect(seen.has(r.parent_id)).toBe(true)
    seen.add(r.unit_id)
  }
  expect(rows.find((r) => r.unit_id === subUnitId(subs[0]))?.parent_id).toBe(layerUnitId(FDE_LAYERS[0]))
})

test('"my route" covers every sub-layer exactly once', () => {
  const ids = FDE_ROUTE.flatMap((p) => p.ids)
  expect(ids.sort()).toEqual(subs.map((s) => s.id).sort())
})

test('every sub-layer has ideas, two explain-it-back questions, and https sources', () => {
  for (const s of subs) {
    expect(s.c.length).toBeGreaterThanOrEqual(3)
    expect(s.qs).toHaveLength(2)
    expect(s.src.length).toBeGreaterThanOrEqual(1)
    for (const [, url] of s.src) expect(url.startsWith('https://')).toBe(true)
  }
})

test('FDE-plan coverage tallies: 9 covered, 6 partial, 22 gaps', () => {
  const n = (k: string) => subs.filter((s) => s.fde === k).length
  expect([n('covered'), n('partial'), n('gap')]).toEqual([9, 6, 22])
})

test('mastery round-trips through unit_progress status + competency level', () => {
  for (const m of [0, 1, 2, 3] as Mastery[]) expect(progressToMastery(masteryToProgress(m))).toBe(m)
  expect(progressToMastery(undefined)).toBe(0)
  expect(masteryToProgress(2).status).toBe('done') // public pages count Can explain+ as done
})

test('FDE units are portfolio units: artifacts accept them and tag them by layer', () => {
  expect(isPortfolioUnit('fde-m-attn')).toBe(true)
  const f = new FormData()
  f.append('unitIds', 'fde-m-attn')
  f.append('kind', 'writeup')
  f.append('title', 'Attention, explained')
  expect(parseArtifactForm(f).ok).toBe(true)
  const [v] = artifactViews([
    mapSubmission({ unit_id: 'fde-m-attn', unit_ids: ['fde-m-attn'], kind: 'writeup', title: 'x', public_summary: null, artifact_url: null, submitted_on: '2026-12-06' }),
  ])
  expect(v.tags[0].label).toBe(`FDE 2 · ${findFdeUnit('fde-m-attn')!.sub.t}`)
  expect(v.earlierCurriculum).toBe(false)
})

test('sync SQL upserts every FDE row; migration 0009 is service-role only', () => {
  const sql = buildFdeUpsertSql()
  expect(sql.match(/^\s+\('fde-/gm)).toHaveLength(rows.length)
  const mig = readFileSync(join(import.meta.dir, '..', 'supabase', 'migrations', '0009_unit_notes.sql'), 'utf8')
  expect(mig).toContain('grant execute on function public.uni_unit_notes(text[], int) to service_role')
  expect(mig).toContain('from public, anon, authenticated')
  expect(mig).not.toMatch(/create\s+(or\s+replace\s+)?view/i)
})
