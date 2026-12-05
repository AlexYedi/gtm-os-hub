import { assertPublicSafe, scrub } from '../public-safety'
import { publicClient } from '../supabase/public'

/**
 * PUBLIC learning shapes. Note what is ABSENT (cf. PublicCommit in github.ts):
 * no submission body_md, no time-entry timestamps, no notes, no emails, no
 * forecast/pace. The TYPE is the primary PII control — pace lives only in the
 * internal learning.* views read by the service-role cockpit, never here.
 */
export interface PublicProgress {
  unitId: string
  level: string
  subtasksTotal: number
  subtasksDone: number
  pctDone: number
}

export interface PublicSubmission {
  unitId: string // primary unit
  unitIds: string[] // every linked unit (primary included); G-04 D6
  kind: string
  title: string
  summary: string | null // public_summary only — never body_md
  artifactUrl: string | null
  submittedOn: string
}

export interface PublicPortfolio {
  progress: PublicProgress[]
  submissions: PublicSubmission[]
}
/** @deprecated use PublicPortfolio (G-04). */
export type PublicUniversity = PublicPortfolio

// Raw row shapes from the v_public_* views (PII-free by construction).
interface ProgressRow {
  unit_id: string
  level: string
  subtasks_total: number | null
  subtasks_done: number | null
  pct_done: number | null
}
interface SubmissionRow {
  unit_id: string
  kind: string
  title: string | null
  public_summary: string | null
  artifact_url: string | null
  submitted_on: string
  unit_ids?: string[] | null // added by 0007; absent on an un-migrated DB
}

/**
 * G-04 D7: links into the Clay app need a sign-in and expose workspace/table ids, so they never
 * render publicly. university.clay.com (the public course pages) is fine. Anything unparseable
 * is dropped too (default-deny).
 */
export function publicArtifactUrl(raw: string | null | undefined): string | null {
  if (!raw) return null
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    return null
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
  const host = u.hostname.toLowerCase()
  const isClay = host === 'clay.com' || host.endsWith('.clay.com') || host === 'clay.run' || host.endsWith('.clay.run')
  if (isClay && host !== 'university.clay.com') return null
  return raw
}

export function mapProgress(r: ProgressRow): PublicProgress {
  return {
    unitId: r.unit_id,
    level: r.level,
    subtasksTotal: r.subtasks_total ?? 0,
    subtasksDone: r.subtasks_done ?? 0,
    pctDone: r.pct_done ?? 0,
  }
}

export function mapSubmission(r: SubmissionRow): PublicSubmission {
  // body_md is deliberately not read. Free text is scrubbed as belt-and-suspenders.
  return {
    unitId: r.unit_id,
    unitIds: r.unit_ids && r.unit_ids.length ? [...new Set([r.unit_id, ...r.unit_ids])] : [r.unit_id],
    kind: r.kind,
    title: scrub(r.title ?? ''),
    summary: r.public_summary ? scrub(r.public_summary) : null,
    artifactUrl: publicArtifactUrl(r.artifact_url),
    submittedOn: r.submitted_on,
  }
}

const FIXTURE: PublicPortfolio = { progress: [], submissions: [] }

const SUBMISSION_COLS = 'unit_id, kind, title, public_summary, artifact_url, submitted_on'

/**
 * Fetch the PUBLIC portfolio payload (progress + publish-gated artifacts only). No pace, ever (G-04 D9).
 * Without Supabase env (local/no-network) returns an empty fixture so the page always renders.
 * Every return path passes through assertPublicSafe — the egress gate.
 */
export async function getPublicPortfolio(): Promise<PublicPortfolio> {
  const sb = publicClient()
  if (!sb) {
    assertPublicSafe(FIXTURE, 'portfolio fixture')
    return FIXTURE
  }

  const [progressRes, subsRes] = await Promise.all([
    sb.from('v_public_progress').select('unit_id, level, subtasks_total, subtasks_done, pct_done'),
    sb.from('v_public_submissions').select(`${SUBMISSION_COLS}, unit_ids`),
  ])

  // Deploy-order guard: before 0007 the view has no unit_ids (42703 undefined_column). Fall back to
  // the pre-0007 columns rather than silently rendering an empty portfolio.
  let subsData = subsRes.data as SubmissionRow[] | null
  if (subsRes.error && subsRes.error.code === '42703') {
    const retry = await sb.from('v_public_submissions').select(SUBMISSION_COLS)
    subsData = retry.data as SubmissionRow[] | null
  }

  const out: PublicPortfolio = {
    progress: ((progressRes.data as ProgressRow[] | null) ?? []).map(mapProgress),
    submissions: (subsData ?? []).map(mapSubmission),
  }

  assertPublicSafe(out, 'portfolio public payload') // egress NET — throws on any PII hit
  return out
}

/** @deprecated use getPublicPortfolio (G-04). */
export const getPublicUniversity = getPublicPortfolio
