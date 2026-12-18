# G-04 · GTM Portfolio on Clay University (GTM)

**Linear:** GTM-35 (settles GTM-11) · **Repo:** gtm-os-hub · **Branch:** `alex/gtm-35-hub-pivot-retire-gtm-university-curriculum-gtm`
**Source data:** `docs/specs/gtm/clay-university-catalog-2026-12-05.md` (references only)

## Product
Clay University is the curriculum. The Hub stops teaching and starts showing **my output**: progress through
Clay's 17 courses and 3 certification tracks, plus the notes, builds, tests and write-ups made along the way.
`/university` becomes `/portfolio`. Nothing from Clay's lessons is copied: we store titles, slugs, links, levels,
order and stated minutes, nothing else.

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Re-scope the existing `learning` schema, add-only.** Migration `0007` adds columns, one table, widens two check constraints, appends one column to one view, adds one view and two RPCs. Nothing is dropped or renamed. | Keeps the PII tests, the three `v_public_*` views and the daily health check green with no CI workflow change. |
| D2 | **The Clay catalog is content-as-code** (`content/clay/catalog.ts`), synced into `learning.curriculum_unit` the same way as the old curriculum (SQL printed by the sync script, then pasted into the SQL editor). | Same pattern as before, and the catalog can be reviewed in a PR. Each entry carries `verifiedOn`. |
| D3 | **`unit_id` scheme:** `clay-course-<slug>`, `clay-lesson-<slug>`, `clay-cert-<track>`, `clay-cert-<track>-<step>`. Clay's slug is stored separately in `source_slug`. | The typed prefix is needed because lesson slug `crm-enrichment` equals course slug `crm-enrichment`. All 172 lesson slugs are otherwise unique (checked). If Clay renames a slug, we update `source_slug`/`source_url`, and the `unit_id` never changes (AGENTS.md rule 7). |
| D4 | **Map onto the existing levels; don't add new ones.** area `clay-courses` → module per course → subtask per lesson. area `clay-certifications` → module per track → subtask per step (Build, Submit, Interview). A new `unit_type` column carries the real meaning. | `v_progress_rollup` / `v_public_progress` count `level = 'subtask'`, so course and track rollups work with **no view change**. |
| D5 | **Old GTM University units are retired in place:** `retired_at = '2026-12-05'` on every non-`clay-` row. Rows, progress, time and submissions are kept. `content/curriculum/` and its tests stay as the record but no longer render. | CLAUDE.md: no destructive migrations, slugs immutable. |
| D6 | **`submission` becomes the portfolio artifact.** Widen `kind` to add `note`, `build`, `eval`, `writeup`, `clay_link`. Old values stay valid. New join table `learning.submission_unit` links one artifact to many units, backfilled from `submission.unit_id`, which stays as the primary unit. | Smallest change that delivers many-to-many links without breaking the existing upsert key. |
| D7 | **Public artifact links to the Clay app are dropped** (`app.clay.com` and `*.clay.com` other than `university.clay.com`): the public mapper sets `artifactUrl` to null for them. A Clay build goes public through a write-up or a screenshot instead. | Those URLs need a sign-in and expose workspace and table IDs. Enforced in `mapSubmission` and tested. |
| D8 | **Pace is measured against Clay's stated minutes** in a new cockpit-only view, `learning.v_clay_pace`: actual minutes on done lessons ÷ stated minutes for those lessons, × stated minutes left. Cold start until 4 lessons are done. Unitless "(n)" durations are read as minutes and flagged (`minutes_stated_unit = false`). The old `v_forecast` stays untouched (it's complexity-based, and Clay lessons have no complexity). | Real velocity against a real yardstick, with no invented complexity scores. |
| D9 | **GTM-11 (public pace): keep pace private, and close GTM-11 as decided.** Public pages show completion and published artifacts only. No time totals, no ratio, no forecast. | (1) A public ratio against Clay's stated minutes reads as a benchmark, and building past the lesson (the point of the portfolio) makes it look slow. (2) The portfolio's signal is verifiable: artifacts and certificates. Time is self-reported. (3) There's no data yet, and rule 3 forbids estimates. (4) Leaving pace out of every public view is the cheapest guarantee. **Revisit when** a certification track is passed: then consider per-course *totals* only, following the recipe already written in GTM-11. |
| D10 | **System map: change labels only.** Node ids `learning` / `university` stay; the label becomes "GTM Portfolio" and the blurb changes. | Avoids a conflict with the open `feat/system-map-spine-counts` worktree and keeps `system-status.test.ts` ids stable. |

## Data model: `supabase/migrations/0007_portfolio_clay.sql`
```sql
alter table learning.curriculum_unit
  add column unit_type text check (unit_type in ('course','lesson','cert_track','cert_step')),  -- null on retired v1 rows
  add column source_slug text,
  add column source_url text check (source_url is null or source_url like 'https://%'),
  add column stated_minutes smallint,
  add column minutes_stated_unit boolean,
  add column verified_on date,
  add column retired_at timestamptz;
update learning.curriculum_unit set retired_at = '2026-12-05' where unit_id not like 'clay-%' and retired_at is null;

-- widen, never narrow: old values remain valid
alter table learning.submission drop constraint submission_kind_check,
  add constraint submission_kind_check check (kind in
    ('exercise','project','capstone','note','build','eval','writeup','clay_link'));

create table learning.submission_unit (
  submission_id uuid not null references learning.submission(submission_id),
  unit_id text not null references learning.curriculum_unit(unit_id),
  primary key (submission_id, unit_id));
alter table learning.submission_unit enable row level security;  -- + self policy, same shape as 0001
insert into learning.submission_unit select submission_id, unit_id from learning.submission on conflict do nothing;

-- append-only column on the existing public view (Postgres allows appending with CREATE OR REPLACE)
create or replace view public.v_public_submissions as
  select s.unit_id, l.handle as learner, s.kind, s.title, s.public_summary, s.artifact_url,
         s.submitted_at::date as submitted_on,
         array(select su.unit_id from learning.submission_unit su
               where su.submission_id = s.submission_id order by su.unit_id) as unit_ids
  from learning.submission s join learning.learner l on l.learner_id = s.learner_id
  where s.is_public = true;
```
Plus: `learning.v_clay_pace` (D8; internal, no anon grant). `public.uni_submit_artifact(p_unit_ids text[], p_kind, p_title, p_body_md, p_artifact_url, p_is_public, p_public_summary)` wraps `uni_submit_work` (primary unit = first id) and writes the links. `uni_cockpit_state()` is replaced to add a `clay_pace` key, and its existing keys are unchanged. Both functions are `security definer` with `search_path` pinned, EXECUTE granted to `service_role` only, same pattern as 0003/0004.

The constraint name `submission_kind_check` is the Postgres default. Confirm it in the live DB before applying.

## Catalog: `content/clay/catalog.ts`
- Types: `ClayCourse { slug, title, level: 'beginner'|'intermediate', note?, lessons: ClayLesson[] }`, `ClayLesson { slug, title, minutes: number|null, minutesUnitStated: boolean }`, `ClayCertTrack { id: 'inbound'|'outbound'|'ads', title, steps: [{ id: 'build'|'submit'|'interview', title }], requirementsVerified: false }`. Plus `CATALOG_VERIFIED_ON = '2026-12-05'`.
- 17 courses in Clay's order, using **course-page** slugs where the index and the course page disagree (the snapshot lists them). URLs are derived: `university.clay.com/courses/<slug>`, `/lessons/<slug>`, `/certifications`.
- `lib/clay-catalog.ts`: `flattenClayCatalog()` → `FlatUnit[]` with the new columns, `assertUniqueClayIds()`, lookups (`findClayUnit`, `courseOfLesson`).
- `scripts/sync-curriculum.ts` prints the Clay catalog upsert by default. The retired tree is no longer synced (its rows already exist).

## Routes and surfaces
- **`/portfolio`** (public, ISR 900). Header states plainly that the coursework belongs to Clay University and this page tracks my progress and output. No Clay branding beyond names and links. Stat cards: lessons done/172, courses complete/17, certification steps done/9, published artifacts. Course list: title, level, lesson meter, "Clay ↗" link. Certification tracks: three steps each, with "requirements unverified" shown until Alex pastes them in. **Published work:** artifacts tagged with their linked courses/lessons; artifacts linked only to retired units are labelled "earlier curriculum". Empty panels use the rule-3 string.
- **`/cockpit/portfolio`** (private). Course picker (`?course=`), plus lessons with ▶ timer / + log / ✓ done (existing RPCs) and "Open on Clay ↗". Certification step rows. Pace panel from `clay_pace`. Artifact form: kind select, multi-select units (current course's lessons + course + cert steps), public toggle + summary, and a **required "no prospect names / no Clay app links" confirmation before `is_public` is accepted** (server action checks it).
- **Redirects** (`next.config.ts` `redirects()`, permanent): `/university` → `/portfolio`, `/cockpit/university` → `/cockpit/portfolio`. Login lands on `/cockpit/portfolio`. Nav links on `/`, `/signal`, `/system` and `/cockpit` updated. `revalidatePath` targets updated.
- `lib/sources/learning.ts`: `getPublicPortfolio()` (renamed from `getPublicUniversity`, which is kept as an alias until the system-status import moves). `PublicSubmission` gains `unitIds: string[]`. Ends in `assertPublicSafe`, unchanged.
- `lib/portfolio-view.ts` replaces `lib/university-view.ts` for rendering (Clay rollups; no pace).
- `system-status.ts`: `learning` metric = "N/172 lessons", `university` metric = "N published · 17 courses". Both stay derived and fall back to instrumenting when empty.
- Docs: `ARCHITECTURE.md` "University" wording → Portfolio. `docs/GTM_UNIVERSITY.md` gets a "retired 2026-12-05, see G-04" banner. A `CLAUDE.md` note removal is **a separate commit that needs Alex's go**.

## Tests (all dependency-free)
- `lib/clay-catalog.test.ts`: 17 courses, 172 lessons, 3×3 cert steps. Ids unique and prefixed. `crm-enrichment` resolves to two distinct ids. Every URL is `https://university.clay.com/...`. `verifiedOn` is set. The flattened rows have parents before children.
- `lib/sources/learning.test.ts` (adding cases): `mapSubmission` maps `unit_ids`, nulls `app.clay.com` artifact URLs, and keeps `university.clay.com` / GitHub / Notion URLs.
- `lib/public-view-safety.test.ts`: **add** one case asserting `v_public_submissions` still lists no forbidden columns after 0007 (the existing scan already covers it; the new case pins `unit_ids` as the only addition). No edits to existing cases.
- `system-status.test.ts`: unchanged ids; the live-metric assertions are updated to the new strings.
- `curriculum.test.ts`: untouched. The v1 ids remain preserved.
- Gate: `bun run typecheck && bun test && bun run build`.

## Must not
Edit or weaken `lib/public-safety.ts` or the two safety test files (adding cases is fine) · drop or rename any table, column, view or `unit_id` · touch `.github/workflows/*` · copy Clay lesson content · put pace in any public view or type · apply 0007 or the sync SQL to the live DB without Alex's go · hardcode prospect or employer names.

## Gotchas
- 🔴 **The egress scrubber does not catch prospect company or person names** unless they're in `PII_DENYLIST`. Clay builds hold real prospect data. Mitigation: the publish gate is default-off, the required confirmation is enforced server-side, and the Clay-app-URL drop (D7) applies. The human gate is the real control, and the spec says so in the cockpit copy.
- 🔴 **Apply 0007 before deploying the code.** The public query selects `unit_ids`. Against an un-migrated DB the whole submissions read errors, and the page silently shows the empty state. Order: migration → sync SQL → merge.
- 🔴 **The Hub DB has been down since the 4 Dec health-check run.** `supabase-health.yml` failed on 4 Dec (HTTP 000 on Auth and REST) after daily passes. On 5 Dec its hostname returns **NXDOMAIN** on public DNS, and the REST API (service-role key from `.env.local`) can't connect. This is unlike the 13 Sep freeze (504s), so a paused or removed project is likelier. Check the Supabase dashboard before anything is applied. The constraint name and the live row counts are unverified until it's back.
- ⚠️ **How to verify the Hub:** the Supabase MCP connector points at another project, so the Hub is reached only through its REST API, using `SUPABASE_SERVICE_ROLE_KEY`. REST exposes only `public` (the `v_public_*` views and `uni_*` RPCs), not `learning` or `pg_catalog`. So the constraint-name check and the 0007/sync apply happen in the SQL editor, as with 0006.
- ⚠️ **The old `v_forecast` becomes meaningless** once Clay lessons are done (null complexity). The cockpit stops reading it. The view stays, unused.
- ⚠️ **"(n)" durations are assumed to be minutes.** They're flagged per lesson, and the pace panel says so.
- ⚠️ The open worktree `feat/system-map-spine-counts` touches `content/system-map.ts`. D10 limits this PR to label/blurb lines.

## Time estimate (one builder)
| Phase | Estimate | Confidence |
|---|---|---|
| Migration 0007 + pace view + RPCs | 2–3 h | High |
| Catalog content + flatten + sync | 1.5–2 h | High |
| `/portfolio` page + view model | 3–4 h | Medium |
| `/cockpit/portfolio` + actions | 3–4 h | Medium |
| Redirects, nav, system map, docs | 1–1.5 h | High |
| Tests + gate | 1.5–2 h | High |
| Gotcha buffer (25%) | 3–4 h | n/a |
| **Total** | **15–20 h** (~2–3 focused days) | |

## Open items (Alex)
- ~~Certification requirements~~ Settled 5 Dec (GTM-37): the same bars for all three tracks (build 23/25, interview 22.5/25), steps brief → build → submit → interview, order Outbound → Inbound → Ads. Still unknown: cost, prerequisites, retake rules.
- D10 Live Pursuit → YED-585 (Job-Search Engine). Its content stays retired here.
- Close GTM-11 as decided (D9). GTM-3 (Done) and GTM-29 (Canceled) were already closed on 5 Dec.
- Bring the Hub DB back (GTM-36) before 0007 is applied.

**Done when:** the gate passes; `/portfolio` renders 17 courses and 3 tracks with the empty state on a fresh DB; the redirects work; a published test artifact linked to two lessons renders with both tags and with no Clay app URL; 0007 and the sync SQL are ready to paste; the PR title carries G-04.
