#!/usr/bin/env bun
/**
 * Sync the Clay University catalog (content/clay/catalog.ts) -> learning.curriculum_unit.  (G-04)
 *
 *   bun scripts/sync-curriculum.ts --sql        # print idempotent upsert SQL for the Clay catalog (no DB needed)
 *   bun scripts/sync-curriculum.ts --sql --v1   # print the RETIRED GTM University tree (record only; rows already exist)
 *   bun scripts/sync-curriculum.ts              # live upsert — fails with PGRST106 because `learning` is not exposed
 *
 * Requires migration 0007 (the Clay columns). Upsert-only, never prunes, so logged work can't be orphaned.
 * Paste the printed SQL into the Supabase SQL editor.
 */
import { assertPathCoverage, assertUniqueIds, flattenCurriculum } from '../lib/curriculum'
import { assertUniqueClayIds, clayTotals, flattenClayCatalog } from '../lib/clay-catalog'
import { flattenFde } from '../lib/fde'

function sqlStr(v: string): string {
  return `'${v.replace(/'/g, "''")}'`
}
function sqlVal(v: string | number | boolean | null): string {
  if (v === null) return 'null'
  if (typeof v === 'number') return String(v)
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  return sqlStr(v)
}

/** Clay catalog upsert (default). Parents precede children, so the FK holds inside one statement. */
export function buildClayUpsertSql(): string {
  const rows = flattenClayCatalog()
  const values = rows
    .map(
      (r) =>
        `  (${sqlStr(r.unit_id)}, ${sqlVal(r.parent_id)}, ${sqlStr(r.level)}, ${sqlStr(r.domain_id)}, ` +
        `${sqlStr(r.competency_mode)}, null, ${sqlStr(r.title)}, null, false, ${r.sort_order}, ` +
        `${sqlVal(r.unit_type)}, ${sqlVal(r.source_slug)}, ${sqlStr(r.source_url)}, ${sqlVal(r.stated_minutes)}, ` +
        `${sqlVal(r.minutes_stated_unit)}, ${sqlStr(r.verified_on)})`,
    )
    .join(',\n')
  return `-- G-04 Clay catalog sync. Requires 0007. Re-runnable.
insert into learning.curriculum_unit
  (unit_id, parent_id, level, domain_id, competency_mode, kind, title, complexity, is_capstone, sort_order,
   unit_type, source_slug, source_url, stated_minutes, minutes_stated_unit, verified_on)
values
${values}
on conflict (unit_id) do update set
  parent_id = excluded.parent_id, level = excluded.level, domain_id = excluded.domain_id,
  competency_mode = excluded.competency_mode, title = excluded.title, sort_order = excluded.sort_order,
  unit_type = excluded.unit_type, source_slug = excluded.source_slug, source_url = excluded.source_url,
  stated_minutes = excluded.stated_minutes, minutes_stated_unit = excluded.minutes_stated_unit,
  verified_on = excluded.verified_on, synced_at = now();`
}

/** FDE track upsert (G-06). Plain columns only; parents precede children. */
export function buildFdeUpsertSql(): string {
  const values = flattenFde()
    .map(
      (r) =>
        `  (${sqlStr(r.unit_id)}, ${sqlVal(r.parent_id)}, ${sqlStr(r.level)}, 'fde', 'leveled', ${sqlVal(r.kind)}, ` +
        `${sqlStr(r.title)}, null, false, ${r.sort_order}, ${sqlStr(r.verified_on)})`,
    )
    .join(',\n')
  return `-- G-06 FDE track sync. Re-runnable.
insert into learning.curriculum_unit
  (unit_id, parent_id, level, domain_id, competency_mode, kind, title, complexity, is_capstone, sort_order, verified_on)
values
${values}
on conflict (unit_id) do update set
  parent_id = excluded.parent_id, level = excluded.level, kind = excluded.kind, title = excluded.title,
  sort_order = excluded.sort_order, verified_on = excluded.verified_on, retired_at = null, synced_at = now();`
}

/** The retired GTM University tree (kept for the record; not synced by default). */
export function buildUpsertSql(): string {
  const rows = flattenCurriculum()
  const values = rows
    .map(
      (r) =>
        `  (${sqlStr(r.unit_id)}, ${sqlVal(r.parent_id)}, ${sqlStr(r.level)}, ${sqlStr(r.domain_id)}, ` +
        `${sqlStr(r.competency_mode)}, ${sqlVal(r.kind)}, ${sqlStr(r.title)}, ${sqlVal(r.complexity)}, ` +
        `${sqlVal(r.is_capstone)}, ${r.sort_order})`,
    )
    .join(',\n')
  return `insert into learning.curriculum_unit
  (unit_id, parent_id, level, domain_id, competency_mode, kind, title, complexity, is_capstone, sort_order)
values
${values}
on conflict (unit_id) do update set
  parent_id = excluded.parent_id, level = excluded.level, domain_id = excluded.domain_id,
  competency_mode = excluded.competency_mode, kind = excluded.kind, title = excluded.title,
  complexity = excluded.complexity, is_capstone = excluded.is_capstone,
  sort_order = excluded.sort_order, synced_at = now();`
}

async function main() {
  const v1 = process.argv.includes('--v1')
  if (v1) {
    assertUniqueIds()
    assertPathCoverage()
  } else {
    assertUniqueClayIds()
  }
  if (process.argv.includes('--sql')) {
    console.log(v1 ? buildUpsertSql() : `${buildClayUpsertSql()}\n\n${buildFdeUpsertSql()}`)
    return
  }
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    console.error('Live sync needs SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY. Use --sql to print SQL instead.')
    process.exit(1)
  }
  const { createClient } = await import('@supabase/supabase-js')
  const sb = createClient(url, key, { auth: { persistSession: false } })
  const now = new Date().toISOString()
  const rows = (v1 ? flattenCurriculum() : flattenClayCatalog()).map((r) => ({ ...r, synced_at: now }))
  const { error } = await sb.schema('learning').from('curriculum_unit').upsert(rows, { onConflict: 'unit_id' })
  if (error) {
    console.error('Sync failed:', error.message)
    // `learning` is deliberately not exposed to the Data API (only `public` is) → PGRST106.
    if (error.code === 'PGRST106') console.error('Use: bun run sync:curriculum:sql, then paste the output into the SQL editor.')
    process.exit(1)
  }
  const t = clayTotals()
  console.error(v1 ? `Synced ${rows.length} retired units.` : `Synced ${rows.length} units (${t.courses} courses, ${t.lessons} lessons, ${t.certSteps} cert steps).`)
}

if (import.meta.main) main()
