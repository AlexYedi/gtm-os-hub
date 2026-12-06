# G-05 · Going Deeper modules 4–7 (GTM)

**Linear:** GTM-38 · **Decisions:** Alex on GTM-35 (5 Dec 2026; panel review by Claude, Gemini and Codex), plus GTM-38 (sequencing, pipeline agent)

## Product
After the three Clay certifications, four themed modules of **Alex's own build briefs** cover what Clay's courses don't.
Clay stays the focus and is listed first. **Nothing is locked:** any module can be opened and worked on in parallel with Clay.

| Module | Core units | Optional |
|---|---|---|
| 4 · Targeting and signal quality | `d3-sde-explainable`, `d10-th-signal-precision`, `d3-act-warm-crm`, `d3-sde-closed-won-icp` (needs data) | — |
| 5 · Measurement and the commercial case | `d2-am-roi-model`, `d4-exp-ab-design`, `d10-th-inbound-funnel`, `d4-exp-causal` (needs data) | — |
| 6 · Trustworthy AI in GTM | `d5-eval-harness`, `d5-ov-gates`, `d9-tc-design-doc` | — |
| 7 · Account Expansion & Product-Led Sales | `d7-health`, **`m7-plg-usage-queue`** (new), **`m7-plg-user-to-buyer`** (new), `d7-msp`, `d10-cr-qbr` | `d3-act-pipeline-agent`, `d10-cr-renewal-save`, `d1-deal-memo`, `d10-cr-book-review` |

16 core units and 4 optional. Module 7 links the Clay lessons it uses (HG Insights "Mapping Company Relationships and Ownership" and CRM Enrichment are required; "Forecasting with Parent Company Data" and Clay MCP for Reps are optional).

## Decisions
| # | Decision | Why |
|---|---|---|
| E1 | **Membership and order live in code** (`content/deeper/modules.ts`), like the old path stages. No reparenting in the DB. | Old units keep their rows and parents untouched. The order is for display only. |
| E2 | **Promoted units keep their original ids.** Migration `0008` only clears `retired_at` on the 18 promoted ids and inserts the 2 new `m7-` rows (subtask level, no parent). | Immutable ids (AGENTS.md rule 7). The CLAUDE.md exception is from GTM-38. |
| E3 | **Titles and briefs are written fresh** in the module file, not read from `content/curriculum`. | The d10 ids keep resolving after d10 moves out (YED-585). |
| E4 | **Never lock.** No unlock gates, no disabled controls. The cockpit picker lists courses 1–17, then M4–M7. | Alex, GTM-38. |
| E5 | **AE archetype tag per unit** (high-velocity, full-cycle or both). It's shown on both pages; a filter UI is deferred. | GTM-35 archetypes comment. Tags follow the panel's coverage map. Where the panel didn't say, the default is "both". |
| E6 | **Public = completion only**, as in G-04: a "Going deeper x/16 core" stat and a done marker per unit. No time. | G-04 D9. |

## Deploy
Paste `0008_going_deeper.sql` into the SQL editor (expect **18 | 2**), then merge. Either order is safe: before 0008, the new `m7-` units can't log time (FK), and everything else works.

## Out of scope
An archetype filter on `/portfolio`, and certification self-score fields.
