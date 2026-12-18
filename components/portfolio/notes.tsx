import type { UnitNote } from '@/lib/sources/cockpit'

/**
 * Private per-unit notes (G-06). Cockpit-only: notes are never-public artifacts of kind 'note'.
 * Shows the latest notes for the unit and a box to add one.
 */
export function NoteBox({
  unitId,
  notes,
  action,
  placeholder = 'Private note: what clicked, what to revisit, how you would explain it',
}: {
  unitId: string
  notes: UnitNote[]
  action: (formData: FormData) => void | Promise<void>
  placeholder?: string
}) {
  return (
    <details className="mt-3 rounded-md border border-edge bg-paper px-3 py-2">
      <summary className="cursor-pointer font-mono text-[11px] text-ink-soft">
        Notes{notes.length ? ` (${notes.length})` : ''}
      </summary>
      {notes.length ? (
        <ul className="mt-2 space-y-2">
          {notes.slice(0, 5).map((n) => (
            <li key={n.submission_id} className="text-sm text-ink-muted">
              <p className="font-mono text-[10px] text-ink-soft">{new Date(n.submitted_at).toLocaleString()}</p>
              <p className="whitespace-pre-wrap">{n.body_md}</p>
            </li>
          ))}
        </ul>
      ) : null}
      <form action={action} className="mt-2 space-y-2">
        <input type="hidden" name="unitId" value={unitId} />
        <textarea
          name="note"
          rows={3}
          required
          placeholder={placeholder}
          className="w-full rounded-md border border-edge bg-surface px-3 py-2 text-sm"
        />
        <button className="rounded-md border border-edge px-2.5 py-1 text-xs hover:border-accent">Save note</button>
      </form>
    </details>
  )
}
