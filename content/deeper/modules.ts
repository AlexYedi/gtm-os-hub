// Post-Clay modules 4–8 (G-05, GTM-38). FINAL structure from Alex, 6 Dec 2026 (GTM-35 comments:
// the role-motion synthesis + "systems units are mandatory → M8 Stack depth").
//
// Clay teaches the platform (Modules 1–3). These modules are what goes further: the real AE and
// growth-AM motions, and how the modern stack changes them. They are Alex's OWN work, not Clay
// coursework. Existing ids are original GTM University units under their ORIGINAL ids (never renamed;
// complexity ratings unchanged). Titles and briefs live here, not in content/curriculum, so the d10 ids
// keep resolving after D10's job-search units move out (YED-585).
//
// SEQUENCING: listed M4 → M8 after the certifications, M8 after M4–M7 by default — guidance only.
// NOTHING IS LOCKED: any module can be worked in parallel with Clay. No unlock gates, no disabled controls.

/** hv-ae = high-velocity AE (PLG conversion or high-volume consultative), fc-ae = full-cycle AE, growth-am = growth AM. */
export type RoleTag = 'hv-ae' | 'fc-ae' | 'growth-am'
/** live = record attempt 1, take one coaching note, redo the weak segment. build = a real artifact. */
export type UnitMode = 'live' | 'build'

export interface DeeperUnit {
  /** unit_id in learning.curriculum_unit. Immutable. */
  id: string
  title: string
  /** What it produces / how it's scored (one or two lines). */
  produces: string
  /** 1..5, carried over unchanged on old ids. */
  complexity: number
  mode: UnitMode
  /** Role paths this unit counts toward. Empty for M8 (mandatory for everyone, outside the role paths). */
  roles: RoleTag[]
  /** Part of the 19-point shared core. */
  core?: true
  optional?: true
  /** Required, but the result depends on real data. */
  needsData?: string
  /** New id (no v1 row before migration 0008). */
  isNew?: true
  /** Clay lessons/courses used for the mechanics (linked, never mirrored). */
  clayUnitIds?: string[]
}

export interface DeeperModule {
  number: 4 | 5 | 6 | 7 | 8
  slug: 'm4' | 'm5' | 'm6' | 'm7' | 'm8'
  title: string
  summary: string
  units: DeeperUnit[]
}

const ALL: RoleTag[] = ['hv-ae', 'fc-ae', 'growth-am']

/** Shown with every module: one shared synthetic world, and its numbers are labelled. */
export const SYNTHETIC_WORLD_NOTE =
  'One shared synthetic world: a fictional product with its CRM, usage and account data, built once and reused from three starting points (an unworked territory, a mixed inbound/PQL queue, a named multi-brand book). Every number from it is simulated.'

export const DEEPER_MODULES: DeeperModule[] = [
  {
    number: 4,
    slug: 'm4',
    title: 'Source and prioritize pipeline',
    summary: 'Decide what to work: a territory with reasons a rep can quote, and a live queue of inbound, product-usage and open-deal signals.',
    units: [
      { id: 'd3-sde-explainable', title: 'Territory plan with reason codes', produces: 'Reason codes per account, quota pipeline math, a warm-CRM reactivation tier, and a hand-labelled trigger check.', complexity: 3, mode: 'build', roles: ALL },
      { id: 'm7-plg-usage-queue', title: 'Mixed inbound + usage + open-deal queue', produces: 'A queue that changes mid-exercise, with the inbound funnel diagnostic folded in. PLG variant: self-serve to Enterprise conversion, qualify in or out fast, hand larger accounts up.', complexity: 3, mode: 'build', roles: ['hv-ae', 'growth-am'], isNew: true },
    ],
  },
  {
    number: 5,
    slug: 'm5',
    title: 'Discover, win and forecast',
    summary: 'Win the deal: discovery, demo, the buyer’s business case, the close, and a forecast across many concurrent deals.',
    units: [
      { id: 'd10-cr-discovery', title: 'Discovery', produces: 'A pre-call brief plus two recorded 30-minute mocks. High-velocity variant: a compressed first call.', complexity: 3, mode: 'live', roles: ALL, core: true },
      { id: 'd10-cr-demo', title: 'Pain-first demo', produces: 'A demo that opens on the buyer’s problem, POC exit criteria, and a startup-risk objection.', complexity: 3, mode: 'live', roles: ['hv-ae', 'fc-ae'], core: true },
      { id: 'd2-am-roi-model', title: 'The buyer’s business case', produces: 'Conservative, base and upside cases, and a recommendation the buyer can forward to their CFO.', complexity: 3, mode: 'live', roles: ['fc-ae', 'growth-am'], core: true },
      { id: 'd1-deal-memo', title: 'Deal memo', produces: 'MEDDPICC gaps, a buying-group map, a champion test, and a champion-departure contingency.', complexity: 4, mode: 'live', roles: ['fc-ae', 'growth-am'] },
      { id: 'm5-commercial-close', title: 'Commercial close', produces: 'A give-get matrix, a walk-away floor, a recorded procurement negotiation, and a mutual action plan the buyer confirms.', complexity: 3, mode: 'live', roles: ALL, core: true, isNew: true },
      { id: 'd10-cr-deal-walkthrough', title: 'Deal walkthrough', produces: 'Won, lost and stalled deals, under 3 minutes each.', complexity: 2, mode: 'live', roles: ALL, core: true },
      { id: 'm5-pipeline-forecast', title: 'Pipeline forecast', produces: '12–15 concurrent deals updated mid-exercise. Growth-AM variant: separate renewal and expansion lines.', complexity: 3, mode: 'live', roles: ALL, core: true, isNew: true },
      { id: 'd10-cr-ai-fluency', title: 'AI fluency in your own selling', produces: 'Three repeatable seller workflows, their human-approval gates, and one documented model failure each.', complexity: 2, mode: 'live', roles: ALL, core: true },
    ],
  },
  {
    number: 6,
    slug: 'm6',
    title: 'Activate and open expansion',
    summary: 'After signature: the handoff and success plan, the real shape of the account, and the path from power user to buyer.',
    units: [
      { id: 'd7-msp', title: 'Handoff and success plan', produces: 'A sales-to-AM handoff and a success plan tied to executive KPIs.', complexity: 2, mode: 'live', roles: ['fc-ae', 'growth-am'] },
      { id: 'd3-sde-identity', title: 'Account hierarchy and whitespace', produces: 'Buying units and whitespace, with separate confidence for ownership, buyer authority and intro path. Seeded traps: a divested brand, a shared domain, a non-owned franchise.', complexity: 4, mode: 'build', roles: ['growth-am'], clayUnitIds: ['clay-lesson-mapping-company-relationships-and-ownership'] },
      { id: 'm7-plg-user-to-buyer', title: 'Power user to economic buyer', produces: 'Reaching the person who funds the purchase without burning the champion.', complexity: 2, mode: 'live', roles: ['hv-ae', 'growth-am'], isNew: true },
    ],
  },
  {
    number: 7,
    slug: 'm7',
    title: 'Run and grow a named book',
    summary: 'Run a book of accounts: health, business reviews, renewals and an honest account of growth.',
    units: [
      { id: 'd7-health', title: 'Health score', produces: 'Retention risk and expansion readiness, scored separately.', complexity: 3, mode: 'build', roles: ['growth-am'] },
      { id: 'd10-cr-qbr', title: 'Executive business review', produces: 'Value delivered, risk named, and one ask the evidence supports.', complexity: 3, mode: 'live', roles: ['growth-am'] },
      { id: 'd10-cr-renewal-save', title: 'Renewal save', produces: 'Holding value under pressure, with price-increase and champion-departure variants.', complexity: 3, mode: 'live', roles: ['growth-am'] },
      { id: 'd10-cr-book-review', title: 'Book-of-business review', produces: 'A simulated book; the honest split of your own vs organic growth is what gets scored.', complexity: 2, mode: 'live', roles: ['growth-am'] },
      { id: 'd7-winloss', title: 'Win/loss analysis', produces: 'Playbook iteration from what won and what lost.', complexity: 2, mode: 'live', roles: ['fc-ae'], optional: true },
    ],
  },
  {
    number: 8,
    slug: 'm8',
    title: 'Stack depth',
    summary: 'Mandatory for every path, on top of the motion modules, in priority order: the systems work that makes the motions trustworthy.',
    units: [
      { id: 'd9-tc-design-doc', title: 'Design doc for one build', produces: 'A decision-first trade-off document. Trains the “explain your choices” skill.', complexity: 2, mode: 'build', roles: [] },
      { id: 'd5-eval-harness', title: 'Eval harness', produces: 'Labelled cases run against the AI output from the builds, with a regression log.', complexity: 4, mode: 'build', roles: [] },
      { id: 'd5-ov-gates', title: 'Oversight design', produces: 'Approval gates, escalation and a kill switch, designed from the failures the eval finds.', complexity: 3, mode: 'build', roles: [] },
      { id: 'd10-th-signal-precision', title: 'Signal precision', produces: 'How often each signal is actually right, checked against a sample labelled by hand.', complexity: 4, mode: 'build', roles: [] },
      { id: 'd4-exp-ab-design', title: 'Account-level A/B test design', produces: 'A test assigned by account, with sample size and guardrail metrics.', complexity: 3, mode: 'build', roles: [] },
      { id: 'd4-exp-causal', title: 'Causal read with a holdout', produces: 'Whether an intervention produces extra pipeline, not just a better proxy metric.', complexity: 4, mode: 'build', roles: [], needsData: 'Design the holdout now; run it when outcome data exists.' },
      { id: 'd3-sde-closed-won-icp', title: 'ICP from closed-won outcomes', produces: 'The ICP derived from won vs lost deals.', complexity: 4, mode: 'build', roles: [], needsData: 'Needs won/lost data that is allowed to go public.' },
    ],
  },
]

export const ROLE_LABEL: Record<RoleTag, string> = {
  'hv-ae': 'high-velocity AE',
  'fc-ae': 'full-cycle AE',
  'growth-am': 'growth AM',
}

/**
 * D10 split (YED-585, Alex 6 Dec): these 9 D10 units STAY in the Hub and must keep resolving in the public
 * views. Every other D10 unit moves to the job-search system (nothing is deleted). Eight are units above;
 * the ones in FOLDED_INTO live inside another unit's brief and keep their row as-is.
 */
export const HUB_D10_IDS = [
  'd10-cr-discovery', 'd10-cr-demo', 'd10-cr-deal-walkthrough', 'd10-cr-ai-fluency',
  'd10-cr-qbr', 'd10-cr-renewal-save', 'd10-cr-book-review', 'd10-th-signal-precision', 'd10-th-inbound-funnel',
] as const
/** Units whose work is folded into another unit (Alex 6 Dec: "stay folded into the M4 units"). */
export const FOLDED_INTO: Record<string, string> = {
  'd10-th-inbound-funnel': 'm7-plg-usage-queue',
  'd3-act-warm-crm': 'd3-sde-explainable',
}
