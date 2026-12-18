import { DEEPER_MODULES, type DeeperModule, type DeeperUnit } from '../content/deeper/modules'
import { findClayUnit } from './clay-catalog'
import { isFdeUnit } from './fde'

/** Going Deeper lookups (G-05, GTM-38). Display order only — nothing here gates anything. */

export interface DeeperRef {
  unit: DeeperUnit
  module: DeeperModule
}

let index: Map<string, DeeperRef> | null = null
export function findDeeperUnit(unitId: string): DeeperRef | undefined {
  index ??= new Map(DEEPER_MODULES.flatMap((m) => m.units.map((u) => [u.id, { unit: u, module: m }] as const)))
  return index.get(unitId)
}

export const isDeeperUnit = (unitId: string) => !!findDeeperUnit(unitId)

/** Any unit the portfolio tracks today: Clay catalog, post-Clay modules or the FDE track. Everything else is retired v1. */
export const isPortfolioUnit = (unitId: string) => !!findClayUnit(unitId) || isDeeperUnit(unitId) || isFdeUnit(unitId)

export function findModule(slug: string): DeeperModule | undefined {
  return DEEPER_MODULES.find((m) => m.slug === slug)
}

export const deeperUnitLabel = (r: DeeperRef) => `Module ${r.module.number} · ${r.unit.title}`

/** v1 ids promoted back into Going Deeper (un-retired by migration 0008). */
export const promotedIds = () => DEEPER_MODULES.flatMap((m) => m.units.filter((u) => !u.isNew).map((u) => u.id))
/** New Going Deeper ids (inserted by migration 0008). */
export const newIds = () => DEEPER_MODULES.flatMap((m) => m.units.filter((u) => u.isNew).map((u) => u.id))

/** Points (complexity) on a role path across M4–M7, excluding optional units. M8 sits outside the paths. */
export function rolePathPoints(role: import('../content/deeper/modules').RoleTag): number {
  return DEEPER_MODULES.flatMap((m) => m.units)
    .filter((u) => !u.optional && u.roles.includes(role))
    .reduce((n, u) => n + u.complexity, 0)
}
export const corePoints = () =>
  DEEPER_MODULES.flatMap((m) => m.units).filter((u) => u.core).reduce((n, u) => n + u.complexity, 0)
export const modulePoints = (m: DeeperModule) =>
  m.units.filter((u) => !u.optional).reduce((n, u) => n + u.complexity, 0)
