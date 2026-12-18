import { FDE_LAYERS, FDE_VERIFIED_ON, type FdeLayer, type FdeSub } from '../content/fde/pathway'
import type { FlatUnit } from './curriculum'

/**
 * FDE track (G-06, GTM-39). Mapped onto the existing levels so v_progress_rollup works unchanged:
 *   area fde-track → module per layer (fde-layer-<id>) → subtask per sub-layer (fde-<id>).
 * Display order only — nothing here gates anything.
 */

export const FDE_AREA = 'fde-track'
export const layerUnitId = (l: Pick<FdeLayer, 'id'>) => `fde-layer-${l.id}`
export const subUnitId = (s: Pick<FdeSub, 'id'>) => `fde-${s.id}`

export interface FdeFlatUnit extends FlatUnit {
  verified_on: string
}

export function flattenFde(layers: FdeLayer[] = FDE_LAYERS): FdeFlatUnit[] {
  const base = { domain_id: 'fde', competency_mode: 'leveled' as const, complexity: null, is_capstone: false, verified_on: FDE_VERIFIED_ON }
  const rows: FdeFlatUnit[] = [
    { ...base, unit_id: FDE_AREA, parent_id: null, level: 'area', kind: null, title: 'FDE track: the AI stack', sort_order: 2 },
  ]
  layers.forEach((l, li) => {
    rows.push({ ...base, unit_id: layerUnitId(l), parent_id: FDE_AREA, level: 'module', kind: null, title: `${l.n} · ${l.t}`, sort_order: li })
    l.subs.forEach((s, si) => {
      rows.push({ ...base, unit_id: subUnitId(s), parent_id: layerUnitId(l), level: 'subtask', kind: 'exercise', title: s.t, sort_order: si })
    })
  })
  return rows
}

export interface FdeRef {
  sub: FdeSub
  layer: FdeLayer
}
let index: Map<string, FdeRef> | null = null
/** Look up by unit_id (`fde-<id>`). */
export function findFdeUnit(unitId: string): FdeRef | undefined {
  index ??= new Map(FDE_LAYERS.flatMap((l) => l.subs.map((s) => [subUnitId(s), { sub: s, layer: l }] as const)))
  return index.get(unitId)
}
export const isFdeUnit = (unitId: string) => !!findFdeUnit(unitId)
export const fdeUnitLabel = (r: FdeRef) => `FDE ${r.layer.n} · ${r.sub.t}`
export const findLayer = (id: string) => FDE_LAYERS.find((l) => l.id === id)

/**
 * Mastery ↔ learning.unit_progress (existing columns; no schema change):
 *   0 Not started  = not_started
 *   1 Reading      = in_progress, novice
 *   2 Can explain  = done, practitioner
 *   3 Can teach    = done, expert
 * Public views count "done", so the public page shows Can explain or above as done.
 */
export const MASTERY = ['Not started', 'Reading', 'Can explain', 'Can teach'] as const
export type Mastery = 0 | 1 | 2 | 3

export function masteryToProgress(m: Mastery): { status: string; level: string | null } {
  return [
    { status: 'not_started', level: null },
    { status: 'in_progress', level: 'novice' },
    { status: 'done', level: 'practitioner' },
    { status: 'done', level: 'expert' },
  ][m]
}

export function progressToMastery(p: { status?: string; level?: string | null } | undefined): Mastery {
  if (!p || p.status === 'not_started' || !p.status) return 0
  if (p.status === 'in_progress') return 1
  return p.level === 'expert' ? 3 : 2
}
