import { CLAY_CERT_TRACKS, CLAY_COURSES, type ClayCertTrack, type ClayCourse } from '../content/clay/catalog'
import {
  certStepUnitId,
  certTrackUnitId,
  clayTotals,
  courseOfLesson,
  courseUnitId,
  courseUrl,
  findClayUnit,
  isClayUnit,
  lessonUnitId,
} from './clay-catalog'
import type { PublicProgress, PublicSubmission } from './sources/learning'
import { DEEPER_MODULES, type DeeperModule, type RoleTag, type UnitMode } from '../content/deeper/modules'
import { deeperUnitLabel, findDeeperUnit } from './deeper'
import { fdeUnitLabel, findFdeUnit } from './fde'

/**
 * Public view model for /portfolio (G-04). Completion and published artifacts only.
 * NO time, ratio or forecast: pace is cockpit-only (G-04 D9, GTM-11).
 * Totals come from the catalog (content-as-code); "done" comes from v_public_progress.
 */

export interface UnitProgress {
  total: number
  done: number
  pct: number
}
export type ProgressMap = Record<string, UnitProgress>

export function toProgressMap(rows: PublicProgress[]): ProgressMap {
  const m: ProgressMap = {}
  for (const r of rows) m[r.unitId] = { total: r.subtasksTotal, done: r.subtasksDone, pct: r.pctDone }
  return m
}

/** A leaf (lesson / cert step) is done when its own rollup says so. */
const leafDone = (pm: ProgressMap, id: string) => {
  const p = pm[id]
  return !!p && p.total > 0 && p.done >= p.total
}

export interface PortfolioInsights {
  lessonsDone: number
  lessonsTotal: number
  coursesComplete: number
  coursesTotal: number
  certStepsDone: number
  certStepsTotal: number
  /** Post-Clay units M4–M8 (optional ones excluded). */
  deeperDone: number
  deeperTotal: number
  published: number
}

export interface CourseView {
  unitId: string
  slug: string
  title: string
  level: ClayCourse['level']
  note?: string
  url: string
  done: number
  total: number
  pct: number
}

export interface CertStepView {
  unitId: string
  title: string
  done: boolean
}
export interface CertTrackView {
  unitId: string
  title: string
  steps: CertStepView[]
  done: number
}

export function courseViews(pm: ProgressMap, courses: ClayCourse[] = CLAY_COURSES): CourseView[] {
  return courses.map((c) => {
    const total = c.lessons.length
    const done = c.lessons.filter((l) => leafDone(pm, lessonUnitId(l))).length
    return {
      unitId: courseUnitId(c),
      slug: c.slug,
      title: c.title,
      level: c.level,
      note: c.note,
      url: courseUrl(c),
      done,
      total,
      pct: total ? Math.round((100 * done) / total) : 0,
    }
  })
}

export function certViews(pm: ProgressMap, tracks: ClayCertTrack[] = CLAY_CERT_TRACKS): CertTrackView[] {
  return tracks.map((t) => {
    const steps = t.steps.map((s) => {
      const unitId = certStepUnitId(t, s.id)
      return { unitId, title: s.title, done: leafDone(pm, unitId) }
    })
    return {
      unitId: certTrackUnitId(t),
      title: t.title,
      steps,
      done: steps.filter((s) => s.done).length,
    }
  })
}

export function portfolioInsights(pm: ProgressMap, published: number): PortfolioInsights {
  const totals = clayTotals()
  const courses = courseViews(pm)
  const certs = certViews(pm)
  const deeper = deeperViews(pm)
  return {
    lessonsDone: courses.reduce((n, c) => n + c.done, 0),
    lessonsTotal: totals.lessons,
    coursesComplete: courses.filter((c) => c.total > 0 && c.done >= c.total).length,
    coursesTotal: totals.courses,
    certStepsDone: certs.reduce((n, t) => n + t.done, 0),
    certStepsTotal: totals.certSteps,
    deeperDone: deeper.reduce((n, m) => n + m.done, 0),
    deeperTotal: deeper.reduce((n, m) => n + m.total, 0),
    published,
  }
}

export interface ArtifactTag {
  unitId: string
  label: string
}
export interface ArtifactView extends PublicSubmission {
  tags: ArtifactTag[]
  /** True when every linked unit is from the retired GTM University curriculum (not promoted into Going Deeper). */
  earlierCurriculum: boolean
}

/** Human label for a linked unit: lesson → "Course · Lesson", course/cert → its title. */
export function unitLabel(unitId: string): string | null {
  const d = findDeeperUnit(unitId)
  if (d) return deeperUnitLabel(d)
  const f = findFdeUnit(unitId)
  if (f) return fdeUnitLabel(f)
  const u = findClayUnit(unitId)
  if (!u) return null
  if (u.unit_type === 'lesson') {
    const course = courseOfLesson(unitId)
    return course ? `${course.title} · ${u.title}` : u.title
  }
  return u.title
}

export function artifactViews(subs: PublicSubmission[]): ArtifactView[] {
  return subs.map((s) => {
    const tags: ArtifactTag[] = []
    for (const id of s.unitIds) {
      const label = unitLabel(id)
      if (label) tags.push({ unitId: id, label })
    }
    return { ...s, tags, earlierCurriculum: !s.unitIds.some((id) => isClayUnit(id) || !!findDeeperUnit(id) || !!findFdeUnit(id)) }
  })
}

// ── Going Deeper (G-05) — completion only, display order only, nothing locked ──

export interface DeeperUnitView {
  unitId: string
  title: string
  produces: string
  complexity: number
  mode: UnitMode
  roles: RoleTag[]
  optional: boolean
  needsData: string | null
  done: boolean
}
export interface DeeperModuleView {
  number: DeeperModule['number']
  slug: DeeperModule['slug']
  title: string
  summary: string
  units: DeeperUnitView[]
  /** Core (non-optional) units done / total. */
  done: number
  total: number
}

export function deeperViews(pm: ProgressMap, modules: DeeperModule[] = DEEPER_MODULES): DeeperModuleView[] {
  return modules.map((m) => {
    const units = m.units.map((u) => ({
      unitId: u.id,
      title: u.title,
      produces: u.produces,
      complexity: u.complexity,
      mode: u.mode,
      roles: u.roles,
      optional: !!u.optional,
      needsData: u.needsData ?? null,
      done: leafDone(pm, u.id),
    }))
    const core = units.filter((u) => !u.optional)
    return {
      number: m.number,
      slug: m.slug,
      title: m.title,
      summary: m.summary,
      units,
      done: core.filter((u) => u.done).length,
      total: core.length,
    }
  })
}
