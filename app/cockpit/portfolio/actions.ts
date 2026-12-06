'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { assertCockpit } from '@/lib/auth'
import { admin } from '@/lib/supabase/admin'
import { parseArtifactForm } from '@/lib/portfolio-artifact'
import { findFdeUnit, masteryToProgress, type Mastery } from '@/lib/fde'
import { findClayUnit } from '@/lib/clay-catalog'
import { findDeeperUnit, isPortfolioUnit } from '@/lib/deeper'

// Every action re-verifies auth FIRST (Server Actions are public POST endpoints;
// the /cockpit middleware only gates navigation). Same severity as the PII gate.

async function rpc(fn: string, args: Record<string, unknown>) {
  const { error } = await admin().rpc(fn, args)
  if (error) throw new Error(`${fn}: ${error.message}`)
}

function refresh() {
  revalidatePath('/cockpit/portfolio')
  revalidatePath('/portfolio')
  revalidatePath('/cockpit/fde')
  revalidatePath('/fde')
}

export async function startTimerAction(formData: FormData) {
  await assertCockpit()
  const unitId = clayUnitOrNull(formData)
  if (!unitId) return
  await rpc('uni_start_timer', { p_unit_id: unitId, p_client_entry_id: randomUUID() })
  refresh()
}

export async function stopTimerAction(formData: FormData) {
  await assertCockpit()
  const note = (formData.get('note') as string)?.trim() || null
  await rpc('uni_stop_timer', { p_note: note })
  refresh()
}

export async function addManualTimeAction(formData: FormData) {
  await assertCockpit()
  const unitId = clayUnitOrNull(formData)
  const minutes = Number.parseInt(String(formData.get('minutes') || ''), 10)
  const note = (formData.get('note') as string)?.trim() || null
  if (!unitId || !Number.isFinite(minutes) || minutes <= 0) return
  await rpc('uni_add_manual_time', {
    p_unit_id: unitId,
    p_minutes: minutes,
    p_started_at: new Date().toISOString(),
    p_note: note,
    p_client_entry_id: randomUUID(),
  })
  refresh()
}

export async function setStatusAction(formData: FormData) {
  await assertCockpit()
  const unitId = clayUnitOrNull(formData)
  const status = String(formData.get('status') || '')
  const level = (formData.get('level') as string)?.trim() || null
  if (!unitId || !status) return
  await rpc('uni_set_status', { p_unit_id: unitId, p_status: status, p_competency_level: level })
  refresh()
}

/** Retired-curriculum guard: time/status only go to portfolio units (Clay catalog or Going Deeper). */
function clayUnitOrNull(formData: FormData): string | null {
  const unitId = String(formData.get('unitId') || '')
  return unitId && isPortfolioUnit(unitId) ? unitId : null
}

/**
 * Portfolio artifact (G-04 D6). Validation — including the REQUIRED "no prospect names / no Clay app
 * links" confirmation before is_public is accepted — runs here on the server, not only in the form.
 */
export async function submitArtifactAction(formData: FormData) {
  await assertCockpit()
  const back = String(formData.get('back') || '/cockpit/portfolio')
  const safeBack = back.startsWith('/cockpit/portfolio') || back.startsWith('/cockpit/fde') ? back : '/cockpit/portfolio'
  const parsed = parseArtifactForm(formData)
  if (!parsed.ok) {
    const sep = safeBack.includes('?') ? '&' : '?'
    redirect(`${safeBack}${sep}error=${encodeURIComponent(parsed.error)}`)
  }
  const a = parsed.value
  await rpc('uni_submit_artifact', {
    p_unit_ids: a.unitIds,
    p_kind: a.kind,
    p_title: a.title,
    p_body_md: a.bodyMd,
    p_artifact_url: a.artifactUrl,
    p_is_public: a.isPublic,
    p_public_summary: a.publicSummary,
  })
  refresh()
  const sep = safeBack.includes('?') ? '&' : '?'
  redirect(`${safeBack}${sep}saved=1`)
}

/** FDE mastery (G-06): maps the four levels onto unit_progress status + competency level. */
export async function setMasteryAction(formData: FormData) {
  await assertCockpit()
  const unitId = String(formData.get('unitId') || '')
  const m = Number(formData.get('mastery'))
  if (!findFdeUnit(unitId) || ![0, 1, 2, 3].includes(m)) return
  const p = masteryToProgress(m as Mastery)
  await rpc('uni_set_status', { p_unit_id: unitId, p_status: p.status, p_competency_level: p.level })
  refresh()
}

/** Private per-unit note (G-06): saved as a never-public artifact of kind 'note' linked to the unit. */
export async function saveNoteAction(formData: FormData) {
  await assertCockpit()
  const unitId = String(formData.get('unitId') || '')
  const body = String(formData.get('note') || '').trim()
  if (!unitId || !isPortfolioUnit(unitId) || !body) return
  const label = findFdeUnit(unitId)?.sub.t ?? findDeeperUnit(unitId)?.unit.title ?? findClayUnit(unitId)?.title ?? unitId
  await rpc('uni_submit_artifact', {
    p_unit_ids: [unitId],
    p_kind: 'note',
    p_title: `Note · ${label}`.slice(0, 200),
    p_body_md: body.slice(0, 20000),
    p_artifact_url: null,
    p_is_public: false,
    p_public_summary: null,
  })
  refresh()
}
