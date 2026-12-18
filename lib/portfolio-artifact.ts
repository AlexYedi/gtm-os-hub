import { isPortfolioUnit } from './deeper'
import { publicArtifactUrl } from './sources/learning'

/**
 * Server-side validation for the cockpit artifact form (G-04 D6/D7, gotcha 🔴 1).
 * The egress scrubber cannot catch prospect company or person names unless they are in
 * PII_DENYLIST, so publishing requires an explicit human confirmation, checked HERE (on the
 * server), not just in the form. Pure function so it is testable without a DB.
 */

export const ARTIFACT_KINDS = ['note', 'build', 'eval', 'writeup', 'clay_link'] as const
export type ArtifactKind = (typeof ARTIFACT_KINDS)[number]

export interface ArtifactInput {
  unitIds: string[]
  kind: ArtifactKind
  title: string
  bodyMd: string | null
  artifactUrl: string | null
  isPublic: boolean
  publicSummary: string | null
}

export type ArtifactResult = { ok: true; value: ArtifactInput } | { ok: false; error: string }

const str = (v: FormDataEntryValue | null) => (typeof v === 'string' ? v.trim() : '')

export function parseArtifactForm(fd: FormData): ArtifactResult {
  const unitIds = [...new Set(fd.getAll('unitIds').map((v) => str(v)).filter(Boolean))]
  const primary = str(fd.get('primaryUnitId'))
  if (primary && unitIds.includes(primary)) {
    unitIds.splice(unitIds.indexOf(primary), 1)
    unitIds.unshift(primary)
  }
  if (unitIds.length === 0) return { ok: false, error: 'Link at least one course, lesson, certification step or Going Deeper unit.' }
  const unknown = unitIds.find((id) => !isPortfolioUnit(id))
  if (unknown) return { ok: false, error: `Unknown unit: ${unknown}` }

  const kind = str(fd.get('kind')) as ArtifactKind
  if (!ARTIFACT_KINDS.includes(kind)) return { ok: false, error: 'Pick a kind.' }

  const title = str(fd.get('title'))
  if (!title) return { ok: false, error: 'Title is required.' }

  const artifactUrl = str(fd.get('artifactUrl')) || null
  if (artifactUrl && !/^https:\/\//i.test(artifactUrl)) return { ok: false, error: 'Artifact URL must be https.' }

  const isPublic = fd.get('isPublic') === 'on'
  const publicSummary = str(fd.get('summary')) || null
  if (isPublic) {
    if (fd.get('confirmNoPii') !== 'on') {
      return { ok: false, error: 'To publish, confirm there are no prospect names and no Clay app links.' }
    }
    if (artifactUrl && publicArtifactUrl(artifactUrl) === null) {
      return { ok: false, error: 'Clay app links cannot be published. Link a write-up or screenshot instead.' }
    }
    if (!publicSummary) return { ok: false, error: 'A public summary is required to publish.' }
  }

  return {
    ok: true,
    value: { unitIds, kind, title, bodyMd: str(fd.get('body')) || null, artifactUrl, isPublic, publicSummary },
  }
}
