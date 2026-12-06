# G-05 · Post-Clay modules 4–8 (GTM)

**Linear:** GTM-38 · **Source:** Alex's final structure, 6 Dec 2026 (GTM-35 comments: the role-motion synthesis, and the "systems units are mandatory, M8 Stack depth" decision)

## Product
Clay teaches the platform (Modules 1–3). The Hub keeps what goes further: the real AE and growth-AM motions, in lifecycle order, and how the modern stack changes them. M8 adds the systems work.
These are Alex's own work, not Clay coursework. They're **listed after Clay, and M8 after M4–M7, but nothing is locked**: any module can be worked on in parallel.

| Module | Units (c = complexity) | Points |
|---|---|---|
| 4 · Source and prioritize pipeline | `d3-sde-explainable` c3 build · `m7-plg-usage-queue` c3 build (new) | 6 |
| 5 · Discover, win and forecast | `d10-cr-discovery` c3 · `d10-cr-demo` c3 · `d2-am-roi-model` c3 · `d1-deal-memo` c4 · `m5-commercial-close` c3 (new) · `d10-cr-deal-walkthrough` c2 · `m5-pipeline-forecast` c3 (new) · `d10-cr-ai-fluency` c2 | 23 |
| 6 · Activate and open expansion | `d7-msp` c2 · `d3-sde-identity` c4 build · `m7-plg-user-to-buyer` c2 (new) | 8 |
| 7 · Run and grow a named book | `d7-health` c3 build · `d10-cr-qbr` c3 · `d10-cr-renewal-save` c3 · `d10-cr-book-review` c2 · *optional:* `d7-winloss` c2 | 11 |
| 8 · Stack depth (mandatory, in priority order) | `d9-tc-design-doc` c2 · `d5-eval-harness` c4 · `d5-ov-gates` c3 · `d10-th-signal-precision` c4 · `d4-exp-ab-design` c3 · `d4-exp-causal` c4 (needs data) · `d3-sde-closed-won-icp` c4 (needs data) | 24 |

M4–M7 total 48 points, and the full program 72. Role paths across M4–M7: high-velocity AE 24, full-cycle AE 28, growth AM 45. The shared core is 19 (discovery, demo, business case, close, forecast, deal walkthrough, AI fluency). M8 is mandatory for every path and sits outside the path totals.

## Schema (per unit, in `content/deeper/modules.ts`)
- **Module number and order.** Order is the array order, used for display only.
- **Mode:** `live` (record attempt 1, take one coaching note, redo the weak segment) or `build` (a real artifact). There are only 4 builds in M4–M7.
- **Role tags:** `hv-ae`, `fc-ae`, `growth-am`. M8 units have none: they apply to everyone.
- Also: a `core` flag, an `optional` flag, a `needsData` note, and Clay lesson links (linked, never mirrored).
- Old ids keep their complexity ratings unchanged.

## Decisions
| # | Decision | Why |
|---|---|---|
| E1 | **Membership and order live in code.** No reparenting in the DB. | Original rows stay unchanged apart from `retired_at`. |
| E2 | **Migration 0008 is data only:** it clears `retired_at` on the 21 ids in the plan and inserts the 4 new ids (`m5-commercial-close`, `m5-pipeline-forecast`, `m7-plg-usage-queue`, `m7-plg-user-to-buyer`). | Ids are immutable. The new ids need rows so time and progress can reference them. |
| E3 | **Titles and briefs are written fresh** in the module file. | The d10 ids keep resolving after D10's job-search units move (YED-585). The interview-prep units (`d10-cr-number`, `d10-cr-why-commercial`, `d10-cl-90day`, `d10-rd-commercial`) are not in the Hub plan. |
| E4 | **Never lock.** The cockpit picker lists courses 1–17, then M4–M8. | Alex, GTM-38. |
| E5 | **Public = completion only:** a "Going deeper x/24" stat, plus per unit a done marker, mode, role tags and flags. The synthetic-world note appears wherever these units do. | G-04 D9 and rule 3: simulated numbers are labelled. |

## Deploy
Paste `0008_going_deeper.sql` into the SQL editor (expect **21 | 4**), then merge. Before 0008, the four new ids can't log time.

## Out of scope
A role-path filter on `/portfolio`, certification self-score fields, and the shared synthetic world itself (a content build, not Hub code).
