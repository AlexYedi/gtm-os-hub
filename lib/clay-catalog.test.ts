import { expect, test } from 'bun:test'
import { CATALOG_VERIFIED_ON, CERT_CRITERIA, CLAY_CERT_TRACKS, CLAY_COURSES } from '../content/clay/catalog'
import {
  assertUniqueClayIds,
  clayTotals,
  courseOfLesson,
  findClayUnit,
  flattenClayCatalog,
  isClayUnit,
} from './clay-catalog'
import { buildClayUpsertSql } from '../scripts/sync-curriculum'

// G-04 (GTM-35): the Clay catalog is references only, with stable typed unit_ids.

const rows = flattenClayCatalog()

test('catalog size matches the 5 Dec snapshot: 17 courses, 172 lessons, 3×4 cert steps', () => {
  expect(clayTotals()).toEqual({ courses: 17, lessons: 172, certTracks: 3, certSteps: 12 })
  expect(rows.filter((r) => r.unit_type === 'course')).toHaveLength(17)
  expect(rows.filter((r) => r.unit_type === 'lesson')).toHaveLength(172)
  expect(rows.filter((r) => r.unit_type === 'cert_step')).toHaveLength(12)
})

test('unit_ids are unique and every one is clay-prefixed', () => {
  expect(() => assertUniqueClayIds(rows)).not.toThrow()
  for (const r of rows) expect(isClayUnit(r.unit_id)).toBe(true)
})

test('lesson slug crm-enrichment and course slug crm-enrichment resolve to two distinct ids', () => {
  const course = findClayUnit('clay-course-crm-enrichment')
  const lesson = findClayUnit('clay-lesson-crm-enrichment')
  expect(course?.unit_type).toBe('course')
  expect(lesson?.unit_type).toBe('lesson')
  expect(lesson?.parent_id).toBe('clay-course-crm-enrichment')
})

test('every source URL is https://university.clay.com/...', () => {
  for (const r of rows) expect(r.source_url.startsWith('https://university.clay.com/')).toBe(true)
})

test('verifiedOn is set on every row', () => {
  expect(CATALOG_VERIFIED_ON).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  for (const r of rows) expect(r.verified_on).toBe(CATALOG_VERIFIED_ON)
})

test('parents precede children (FK holds inside one upsert)', () => {
  const seen = new Set<string>()
  for (const r of rows) {
    if (r.parent_id) expect(seen.has(r.parent_id)).toBe(true)
    seen.add(r.unit_id)
  }
})

test('levels map onto the existing check constraint; lessons and steps are subtasks', () => {
  for (const r of rows) expect(['area', 'module', 'subtask']).toContain(r.level)
  for (const r of rows.filter((x) => x.unit_type === 'lesson' || x.unit_type === 'cert_step')) {
    expect(r.level).toBe('subtask')
  }
})

test('unitless "(n)" durations are flagged, stated ones are not', () => {
  const welcome = findClayUnit('clay-lesson-welcome-to-the-new-clay')
  expect(welcome?.stated_minutes).toBe(5)
  expect(welcome?.minutes_stated_unit).toBe(false)
  const intro = findClayUnit('clay-lesson-intro-to-web-scraping-limitless-research')
  expect(intro?.minutes_stated_unit).toBe(true)
})

test('cert tracks run Outbound → Inbound → Ads and share one set of pass bars', () => {
  expect(CLAY_CERT_TRACKS.map((t) => t.id)).toEqual(['outbound', 'inbound', 'ads'])
  expect(CERT_CRITERIA.build).toMatchObject({ pass: 23, outOf: 25 })
  expect(CERT_CRITERIA.interview).toMatchObject({ pass: 22.5, outOf: 25 })
  for (const t of CLAY_CERT_TRACKS) expect(t.steps).toBe(CLAY_CERT_TRACKS[0].steps)
  const outbound = rows.find((r) => r.unit_id === 'clay-cert-outbound')
  expect(outbound?.sort_order).toBe(0)
})

test('G-04 cert step ids still exist (unit_ids are immutable); brief is added first', () => {
  for (const t of ['inbound', 'outbound', 'ads'])
    for (const s of ['brief', 'build', 'submit', 'interview'])
      expect(findClayUnit(`clay-cert-${t}-${s}`)?.unit_type).toBe('cert_step')
  expect(CLAY_CERT_TRACKS[0].steps[0].id).toBe('brief')
})

test('courseOfLesson finds the owning course', () => {
  expect(courseOfLesson('clay-lesson-exporting')?.slug).toBe('crm-enrichment')
  expect(courseOfLesson('d3-nope')).toBeUndefined()
})

test('catalog holds references only: no body/summary/content fields on courses or lessons', () => {
  const allowedCourse = new Set(['slug', 'sourceSlug', 'title', 'level', 'note', 'lessons'])
  const allowedLesson = new Set(['slug', 'sourceSlug', 'title', 'minutes', 'minutesUnitStated'])
  for (const c of CLAY_COURSES) {
    for (const k of Object.keys(c)) expect(allowedCourse.has(k)).toBe(true)
    for (const l of c.lessons) for (const k of Object.keys(l)) expect(allowedLesson.has(k)).toBe(true)
  }
})

test('sync SQL upserts every Clay row and escapes quotes', () => {
  const sql = buildClayUpsertSql()
  expect(sql).toContain("'clay-lesson-we-made-24-prompts-so-you-dont-have-to-automated-outbound'")
  expect(sql).toContain("'Your Crash Course on Clay''s Sequencer'")
  expect(sql.match(/^\s+\('clay-/gm)).toHaveLength(rows.length)
})
