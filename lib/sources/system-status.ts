import { assertPublicSafe } from '../public-safety'
import { formatDate } from '../format'
import { NODES, type SystemNode } from '../../content/system-map'
import { getPublicCommits, type PublicCommit } from './github'
import { getPublicRoadmap, type PublicRoadmapSummary } from './linear'
import { getPublicSpineStats, type PublicSpineStats } from './spine'
import { getPublicTopicIntelligence } from './topic-intelligence'
import { getPublicPortfolio } from './learning'
import { toProgressMap, portfolioInsights } from '../portfolio-view'

/**
 * Node status is a first-class HONESTY TAXONOMY, enforced here in the data layer, not in
 * prose (systems-lens leverage point):
 *   live         = adapter has a real read path AND returned data → carries a real metric
 *   instrumenting = wired, no data yet → metric is null, UI renders the INSTRUMENTING string
 *   planned      = not yet wired at all → metric null, UI renders '—'
 * A metric is only ever attached to a `live` node; instrumenting/planned carry metric:null so
 * no number can appear beside a node that hasn't measured anything.
 */
export type NodeStatus = 'live' | 'instrumenting' | 'planned'

export interface NodeState {
  status: NodeStatus
  metric: string | null
}
export type StatusMap = Record<string, NodeState>

export interface SystemStatus {
  nodes: SystemNode[]
  status: StatusMap
}

// Inputs to the PURE assembler — already-safe values fanned in from existing adapters.
export interface StatusParts {
  commits: PublicCommit[]
  roadmap: PublicRoadmapSummary
  linearConfigured: boolean
  /** GTM Portfolio (G-04). Completion + published counts only — never pace. */
  university: { lessonsDone: number; lessonsTotal: number; published: number; coursesTotal: number } | null
  spine: PublicSpineStats
  topic: { themes: number; intersections: number } | null
  deploy: { env: string | null; sha: string | null }
}

const INSTRUMENTING_STATE: NodeState = { status: 'instrumenting', metric: null }
const PLANNED_STATE: NodeState = { status: 'planned', metric: null }
function liveState(metric: string): NodeState {
  return { status: 'live', metric }
}

function count(n: number | null, unit: string): string | null {
  return n == null ? null : `${n.toLocaleString('en-US')} ${unit}`
}

function spineMetric(spine: PublicSpineStats, topic: StatusParts['topic']): NodeState {
  const parts = [
    count(spine.signalCount, 'signals'),
    count(spine.entityCount, 'entities'),
    count(spine.eventCount, 'events'),
    topic ? `${topic.themes} themes · ${topic.intersections} pairs` : null,
  ].filter((x): x is string => x != null)
  return parts.length > 0 ? liveState(parts.join(' · ')) : INSTRUMENTING_STATE
}

/**
 * Pure assembler: safe parts → per-node status map. No I/O. Every metric is DERIVED from the
 * parts, never hardcoded (no 396/59/452, no stale "14 tests" literal). This is the tested core.
 */
export function buildStatusMap(p: StatusParts): StatusMap {
  return {
    github:
      p.commits.length > 0
        ? liveState(`${p.commits[0].kind} · ${formatDate(p.commits[0].date)}`)
        : INSTRUMENTING_STATE,

    // Live only when configured AND real counts came back; a keyed-but-empty read stays honest.
    linear:
      p.linearConfigured && p.roadmap.total > 0
        ? liveState(`${p.roadmap.counts.in_progress} in flight · ${p.roadmap.total} tracked`)
        : INSTRUMENTING_STATE,

    learning: p.university ? liveState(`${p.university.lessonsDone}/${p.university.lessonsTotal} lessons`) : INSTRUMENTING_STATE,

    university: p.university
      ? liveState(`${p.university.published} published · ${p.university.coursesTotal} courses`)
      : INSTRUMENTING_STATE,

    // Aggregate counts (v_public_spine_stats) first, then topic intelligence; either alone is
    // enough to be live. All derived, never hardcoded; both empty → instrumenting.
    spine: spineMetric(p.spine, p.topic),

    // Live by construction (you are looking at it). No fabricated uptime — just where it runs.
    hub: liveState(
      p.deploy.env
        ? `${p.deploy.env}${p.deploy.sha ? ` · ${p.deploy.sha.slice(0, 7)}` : ''}`
        : 'local dev',
    ),

    // Live by construction; qualitative metric, never a stale test-count literal.
    'egress-gate': liveState('default-deny · enforced on every fetch'),

    public: liveState('serving / · /system'),

    notion: PLANNED_STATE,
  }
}

/**
 * Fan out to the already-safe source adapters, assemble the status map, and gate the WHOLE
 * public payload (nodes + status) once at the boundary. Each adapter already runs its own
 * assertPublicSafe; this is the belt over the suspenders. Degrades gracefully — a source that
 * returns nothing simply renders instrumenting.
 */
export async function getSystemStatus(): Promise<SystemStatus> {
  const [commits, roadmap, spine, topicIntel, uni] = await Promise.all([
    getPublicCommits(1).catch(() => [] as PublicCommit[]),
    getPublicRoadmap(),
    getPublicSpineStats(),
    getPublicTopicIntelligence(),
    getPublicPortfolio(),
  ])

  // Live only when real rows came back; a keyed-but-empty read stays honest (instrumenting).
  const topic =
    topicIntel.movement.length > 0 || topicIntel.intersections.length > 0
      ? { themes: topicIntel.movement.length, intersections: topicIntel.intersections.length }
      : null

  const university =
    uni.progress.length > 0
      ? (() => {
          const i = portfolioInsights(toProgressMap(uni.progress), uni.submissions.length)
          return {
            lessonsDone: i.lessonsDone,
            lessonsTotal: i.lessonsTotal,
            published: i.published,
            coursesTotal: i.coursesTotal,
          }
        })()
      : null

  const status = buildStatusMap({
    commits,
    roadmap,
    linearConfigured: Boolean(process.env.LINEAR_API_KEY),
    university,
    spine,
    topic,
    deploy: {
      env: process.env.VERCEL_ENV ?? null,
      sha: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
    },
  })

  const payload: SystemStatus = { nodes: NODES, status }
  assertPublicSafe(payload, 'system map') // gate nodes (authored blurbs) + derived metrics
  return payload
}
