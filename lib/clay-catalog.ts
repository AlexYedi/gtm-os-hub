import {
  CATALOG_VERIFIED_ON,
  CLAY_CERT_TRACKS,
  CLAY_COURSES,
  CLAY_UNIVERSITY_URL,
  type ClayCertTrack,
  type ClayCourse,
  type ClayLesson,
} from '../content/clay/catalog'
import type { FlatUnit } from './curriculum'

/**
 * Clay catalog → learning.curriculum_unit rows (G-04 D3/D4).
 * Mapped onto the EXISTING levels so v_progress_rollup works unchanged:
 *   area clay-courses → module per course → subtask per lesson
 *   area clay-certifications → module per track → subtask per step
 * `unit_type` carries the real meaning.
 */

export type ClayUnitType = 'course' | 'lesson' | 'cert_track' | 'cert_step'

export interface ClayFlatUnit extends FlatUnit {
  unit_type: ClayUnitType | null
  source_slug: string | null
  source_url: string
  stated_minutes: number | null
  minutes_stated_unit: boolean | null
  verified_on: string
}

export const CLAY_COURSES_AREA = 'clay-courses'
export const CLAY_CERTS_AREA = 'clay-certifications'

export const courseUnitId = (c: Pick<ClayCourse, 'slug'>) => `clay-course-${c.slug}`
export const lessonUnitId = (l: Pick<ClayLesson, 'slug'>) => `clay-lesson-${l.slug}`
export const certTrackUnitId = (t: Pick<ClayCertTrack, 'id'>) => `clay-cert-${t.id}`
export const certStepUnitId = (t: Pick<ClayCertTrack, 'id'>, stepId: string) => `clay-cert-${t.id}-${stepId}`

export const courseUrl = (c: ClayCourse) => `${CLAY_UNIVERSITY_URL}/courses/${c.sourceSlug ?? c.slug}`
export const lessonUrl = (l: ClayLesson) => `${CLAY_UNIVERSITY_URL}/lessons/${l.sourceSlug ?? l.slug}`
export const CERTIFICATIONS_URL = `${CLAY_UNIVERSITY_URL}/certifications`

export function flattenClayCatalog(
  courses: ClayCourse[] = CLAY_COURSES,
  tracks: ClayCertTrack[] = CLAY_CERT_TRACKS,
): ClayFlatUnit[] {
  const base = {
    domain_id: 'clay',
    competency_mode: 'binary' as const,
    kind: null,
    complexity: null,
    is_capstone: false,
    verified_on: CATALOG_VERIFIED_ON,
  }
  const rows: ClayFlatUnit[] = [
    {
      ...base, unit_id: CLAY_COURSES_AREA, parent_id: null, level: 'area', title: 'Clay University courses',
      sort_order: 0, unit_type: null, source_slug: null, source_url: `${CLAY_UNIVERSITY_URL}/courses`,
      stated_minutes: null, minutes_stated_unit: null,
    },
  ]
  courses.forEach((c, ci) => {
    rows.push({
      ...base, unit_id: courseUnitId(c), parent_id: CLAY_COURSES_AREA, level: 'module', title: c.title,
      sort_order: ci, unit_type: 'course', source_slug: c.sourceSlug ?? c.slug, source_url: courseUrl(c),
      stated_minutes: null, minutes_stated_unit: null,
    })
    c.lessons.forEach((l, li) => {
      rows.push({
        ...base, unit_id: lessonUnitId(l), parent_id: courseUnitId(c), level: 'subtask', title: l.title,
        sort_order: li, unit_type: 'lesson', source_slug: l.sourceSlug ?? l.slug, source_url: lessonUrl(l),
        stated_minutes: l.minutes, minutes_stated_unit: l.minutes === null ? null : l.minutesUnitStated,
      })
    })
  })
  rows.push({
    ...base, unit_id: CLAY_CERTS_AREA, parent_id: null, level: 'area', title: 'Clay certifications',
    sort_order: 1, unit_type: null, source_slug: null, source_url: CERTIFICATIONS_URL,
    stated_minutes: null, minutes_stated_unit: null,
  })
  tracks.forEach((t, ti) => {
    rows.push({
      ...base, unit_id: certTrackUnitId(t), parent_id: CLAY_CERTS_AREA, level: 'module', title: t.title,
      sort_order: ti, unit_type: 'cert_track', source_slug: null, source_url: CERTIFICATIONS_URL,
      stated_minutes: null, minutes_stated_unit: null,
    })
    t.steps.forEach((s, si) => {
      rows.push({
        ...base, unit_id: certStepUnitId(t, s.id), parent_id: certTrackUnitId(t), level: 'subtask',
        title: `${t.title}: ${s.title}`, sort_order: si, unit_type: 'cert_step', source_slug: null,
        source_url: CERTIFICATIONS_URL, stated_minutes: null, minutes_stated_unit: null,
      })
    })
  })
  return rows
}

/** Throw on a duplicate unit_id — ids are the cross-table key. */
export function assertUniqueClayIds(rows: ClayFlatUnit[] = flattenClayCatalog()): void {
  const seen = new Set<string>()
  for (const r of rows) {
    if (seen.has(r.unit_id)) throw new Error(`Duplicate Clay unit_id: ${r.unit_id}`)
    seen.add(r.unit_id)
  }
}

// ── Lookups for rendering ────────────────────────────────────────────────

let index: Map<string, ClayFlatUnit> | null = null
export function findClayUnit(unitId: string): ClayFlatUnit | undefined {
  index ??= new Map(flattenClayCatalog().map((r) => [r.unit_id, r]))
  return index.get(unitId)
}

export function findCourse(slug: string): ClayCourse | undefined {
  return CLAY_COURSES.find((c) => c.slug === slug)
}

export function courseOfLesson(lessonUnitIdValue: string): ClayCourse | undefined {
  return CLAY_COURSES.find((c) => c.lessons.some((l) => lessonUnitId(l) === lessonUnitIdValue))
}

export function clayTotals() {
  return {
    courses: CLAY_COURSES.length,
    lessons: CLAY_COURSES.reduce((n, c) => n + c.lessons.length, 0),
    certTracks: CLAY_CERT_TRACKS.length,
    certSteps: CLAY_CERT_TRACKS.reduce((n, t) => n + t.steps.length, 0),
  }
}

/** True for any unit id from the Clay catalog (everything else is the retired v1 curriculum). */
export const isClayUnit = (unitId: string) => unitId.startsWith('clay-')
