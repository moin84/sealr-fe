import { useRef, useState, type FormEvent } from 'react'
import { assignProjectMember } from '../features/projects/api'
import { ApiError } from '../lib/http'
import { FormDialog } from './FormDialog'

type Props = { projectId: string; onAssigned: () => void }

export function InviteMemberDialog({ projectId, onAssigned }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const value = email.trim()
    if (!value) {
      setError('Enter an email address.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError('Enter a valid email address.')
      return
    }

    setBusy(true)
    setError('')
    try {
      await assignProjectMember(projectId, {
        email: value,
        role: 'project_admin',
        permissions: { view: true, update: true, add: true, delete: true },
      })
      setEmail('')
      dialog.current?.close()
      onAssigned()
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : 'Cannot invite this member. Try again later.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" className="button-secondary" aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}>
        Invite member
      </button>
      <FormDialog dialog={dialog} title="Invite member" busy={busy}
        submitLabel={busy ? 'Inviting…' : 'Invite project admin'}
        onSubmit={submit} onChange={() => setError('')}
        onClose={() => { setEmail(''); setError('') }}>
        <label className="field">
          Workspace email
          <input name="email" type="email" required maxLength={254} autoComplete="email" disabled={busy}
            value={email} onChange={event => setEmail(event.target.value)} />
        </label>
        <label className="field">
          Project role
          <select value="project_admin" disabled>
            <option value="project_admin">Project admin</option>
          </select>
        </label>
        <p className="panel-hint">
          Super admins can only invite project admins. Project admins receive all project permissions.
        </p>
        {error && <p className="form-error" role="alert">{error}</p>}
      </FormDialog>
    </>
  )
}