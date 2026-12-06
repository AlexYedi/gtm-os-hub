'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { assertCockpit } from '@/lib/auth'
import { admin } from '@/lib/supabase/admin'
import { parseArtifactForm } from '@/lib/portfolio-artifact'
import { isPortfolioUnit } from '@/lib/deeper'

// Every action re-verifies auth FIRST (Server Actions are public POST endpoints;
// the /cockpit middleware only gates navigation). Same severity as the PII gate.

async function rpc(fn: string, args: Record<string, unknown>) {
  const { error } = await admin().rpc(fn, args)
  if (error) throw new Error(`${fn}: ${error.message}`)
}

function refresh() {
  revalidatePath('/cockpit/portfolio')
  revalidatePath('/portfolio')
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
  const safeBack = back.startsWith('/cockpit/portfolio') ? back : '/cockpit/portfolio'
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
