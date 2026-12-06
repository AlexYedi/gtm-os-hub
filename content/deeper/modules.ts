// Going Deeper — modules 4–7 after the three Clay certifications (G-05, GTM-38).
// Alex's decisions on GTM-35 (5 Dec 2026; panel review by Claude, Gemini and Codex).
//
// These are Alex's OWN build briefs, not Clay coursework (CLAUDE.md exception, GTM-38).
// Existing ids are retired GTM University units promoted back under their ORIGINAL ids (never
// renamed). Titles and briefs live here, not in content/curriculum, so the d10 ids keep resolving
// after d10 moves out of this repo (YED-585).
//
// SEQUENCING: shown after the certifications, in this order — guidance only. NOTHING IS LOCKED:
// any module can be worked in parallel with Clay. Do not add unlock gates or disabled controls.

/** The AE role a unit trains for (GTM-35 comment, "two AE archetypes"). */
export type AeArchetype = 'high-velocity' | 'full-cycle' | 'both'

export interface DeeperUnit {
  /** unit_id in learning.curriculum_unit. Immutable. */
  id: string
  title: string
  /** What it produces (one line). */
  produces: string
  /** 1..5, carried over from the original unit (new units: set by the panel). */
  complexity: number
  archetype: AeArchetype
  /** Optional units don't count toward the module total. */
  optional?: true
  /** Data-gated: can be designed now, but the result needs real data. */
  needsData?: string
  /** New in Going Deeper (no v1 row before migration 0008). */
  isNew?: true
}

export interface DeeperModule {
  number: 4 | 5 | 6 | 7
  slug: 'm4' | 'm5' | 'm6' | 'm7'
  title: string
  summary: string
  note?: string
  /** Clay lessons/courses used for the mechanics (linked, never mirrored). */
  clayUnitIds?: { required: string[]; optional: string[] }
  units: DeeperUnit[]
}

export const DEEPER_MODULES: DeeperModule[] = [
  {
    number: 4,
    slug: 'm4',
    title: 'Targeting and signal quality',
    summary: 'Sharper outbound targeting: reasons a rep can quote, signals checked against reality, and warm accounts already in the CRM.',
    units: [
      { id: 'd3-sde-explainable', title: 'Explainable account scores', produces: 'Reason codes for each account that a rep can quote.', complexity: 3, archetype: 'full-cycle' },
      { id: 'd10-th-signal-precision', title: 'Signal precision', produces: 'How often each signal is actually right, checked against a sample labelled by hand.', complexity: 4, archetype: 'full-cycle' },
      { id: 'd3-act-warm-crm', title: 'Warm accounts already in the CRM', produces: 'Signal-triggered reactivation of closed-lost and dormant accounts, compared with net-new outreach.', complexity: 3, archetype: 'both' },
      { id: 'd3-sde-closed-won-icp', title: 'ICP from closed-won outcomes', produces: 'The ICP derived from won vs lost deals.', complexity: 4, archetype: 'full-cycle', needsData: 'Needs won/lost data that is allowed to go public.' },
    ],
  },
  {
    number: 5,
    slug: 'm5',
    title: 'Measurement and the commercial case',
    summary: 'Putting numbers on a motion: what it costs today, how to test a change, and how to tell real lift from noise.',
    units: [
      { id: 'd2-am-roi-model', title: 'ROI baseline for one motion', produces: 'What one motion costs per unit today, and what improvement would justify changing it.', complexity: 3, archetype: 'both' },
      { id: 'd4-exp-ab-design', title: 'Account-level A/B test design', produces: 'A test assigned by account, with sample size and guardrail metrics.', complexity: 3, archetype: 'full-cycle' },
      { id: 'd10-th-inbound-funnel', title: 'Inbound funnel diagnosis', produces: 'A timed diagnosis of speed-to-lead, routing and segment conversion, written up for an executive. Synthetic data is labelled as synthetic.', complexity: 3, archetype: 'high-velocity' },
      { id: 'd4-exp-causal', title: 'Causal read on an ad audience', produces: 'Whether an ad audience produces extra pipeline, not just a better match rate.', complexity: 4, archetype: 'both', needsData: 'The holdout can be designed now; the result needs real outcome data.' },
    ],
  },
  {
    number: 6,
    slug: 'm6',
    title: 'Trustworthy AI in GTM',
    summary: 'Proving the AI in the certification builds works, and deciding where a human stays in the loop.',
    units: [
      { id: 'd5-eval-harness', title: 'Eval harness', produces: '10 labelled cases run against AI output from the certification builds, with a regression log.', complexity: 4, archetype: 'both' },
      { id: 'd5-ov-gates', title: 'Oversight design', produces: 'Approval gates, escalation and a kill switch, designed from the failures the eval finds.', complexity: 3, archetype: 'both' },
      { id: 'd9-tc-design-doc', title: 'Design doc for one certified build', produces: 'A decision-first trade-off document. Doubles as the portfolio centrepiece.', complexity: 2, archetype: 'both' },
    ],
  },
  {
    number: 7,
    slug: 'm7',
    title: 'Account Expansion & Product-Led Sales',
    summary: 'Growing an account after the first deal: health, product signals, the path from user to buyer, and the business review. One real parent group runs through every unit.',
    note: 'Portfolio piece, "one parent, two motions": the Outbound certification table run on an unrelated cold prospect and on a sister brand under a landed customer, side by side — what carries over from the relationship, and what must be earned again.',
    clayUnitIds: {
      required: ['clay-lesson-mapping-company-relationships-and-ownership', 'clay-course-crm-enrichment'],
      optional: ['clay-lesson-forecasting-with-parent-company-data', 'clay-course-clay-mcps-for-reps'],
    },
    units: [
      { id: 'd7-health', title: 'Retention risk vs expansion readiness', produces: 'Two separate scores, and which kinds of risk block an expansion ask.', complexity: 3, archetype: 'both' },
      { id: 'm7-plg-usage-queue', title: 'Product-signal queue', produces: 'Two routes from labelled synthetic usage data: a self-serve workspace becomes an AE conversation; a team at its seat limit, or a second team adopting, becomes expansion discovery. Includes accounts to leave alone.', complexity: 3, archetype: 'high-velocity', isNew: true },
      { id: 'm7-plg-user-to-buyer', title: 'Power user to economic buyer', produces: 'A recorded role-play: reaching the economic buyer without burning the champion.', complexity: 2, archetype: 'high-velocity', isNew: true },
      { id: 'd7-msp', title: 'Expansion discovery and mutual plan', produces: 'Adoption milestones, owners, a dated decision, and the question that would disqualify the deal.', complexity: 2, archetype: 'both' },
      { id: 'd10-cr-qbr', title: 'Executive business review', produces: 'A recorded review: value delivered, risk named, and one ask the evidence supports.', complexity: 3, archetype: 'both' },
      { id: 'd3-act-pipeline-agent', title: 'Seller triage across 30+ open deals', produces: 'Stale-deal and risk detection, a drafted next action, and rep approval before anything goes out.', complexity: 4, archetype: 'high-velocity', optional: true },
      { id: 'd10-cr-renewal-save', title: 'Renewal save role-play', produces: 'Holding value when the customer opens with "the budget is not there this year".', complexity: 3, archetype: 'both', optional: true },
      { id: 'd1-deal-memo', title: 'Deal strategy memo', produces: 'A deal memo with a multi-threaded org map, for enterprise account-director loops.', complexity: 4, archetype: 'both', optional: true },
      { id: 'd10-cr-book-review', title: 'Book-of-business review', produces: 'Retention and expansion for a book you ran, and the lesson from each of the top losses.', complexity: 2, archetype: 'both', optional: true, needsData: 'Only with a real book of business.' },
    ],
  },
]
