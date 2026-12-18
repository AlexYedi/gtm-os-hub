# G-06 · FDE track hub and logger (GTM)

**Linear:** GTM-39 · **Source:** the "AI Stack Pathway" page (6 Dec 2026), brought into the Hub at Alex's request.

## Product
The theory side of forward-deployed work: 10 layers of the AI stack (from substrate to market) with 37 sub-layers. Each sub-layer has core ideas, two explain-it-back questions, tools, a pairing with Alex's Clay, post-Clay and Hub work, how the old FDE plan's AI domain (D5) covered it, and sources. It's Alex's own track, not Clay coursework. **Nothing is locked.**

- **`/cockpit/fde`:** layer picker (the stack, filling with mastery), "My route" order, and per sub-layer: ▶ timer, + log, a mastery level (Not started, Reading, Can explain, Can teach), **private notes**, and an artifact form.
- **`/fde`:** completion only. Can explain or above counts as done. No time, notes or pace.
- **Notes also land in `/cockpit/portfolio`:** every Clay lesson, certification step and post-Clay unit row gets the same private notes box.

## Decisions
| # | Decision | Why |
|---|---|---|
| F1 | Content as code in `content/fde/pathway.ts`. Unit ids are `fde-<id>` (immutable). Area `fde-track`, then a module per layer, then a subtask per sub-layer. | Same pattern as the Clay catalog. `v_progress_rollup` works unchanged. |
| F2 | **Mastery uses existing columns:** Reading = in_progress/novice, Can explain = done/practitioner, Can teach = done/expert. | No schema change. |
| F3 | **A note is a never-public artifact of kind `note`,** written by `uni_submit_artifact`. Migration 0009 adds only `uni_unit_notes` (service role) to read notes back. | Reuses the existing artifact store and RLS. No public view changes. |
| F4 | FDE units count as portfolio units: artifacts can link them, and public tags read "FDE n · title". | One artifact store across tracks. |

## Deploy
Paste 0009 plus the FDE catalog sync (one script), then merge. Before 0009 the cockpit renders without notes, and saving a note fails until it's applied.

## Out of scope
File uploads. Artifacts are still links only (see GTM-40).
