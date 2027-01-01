import { useRef, useState, type FormEvent } from 'react'
import { assignProjectMember, type ProjectRole } from '../features/projects/api'
import { ApiError } from '../lib/http'
import { FormDialog } from './FormDialog'

type Props = { projectId: string; role: ProjectRole; onAssigned: () => void }

const extraPermissions = ['update', 'add', 'delete'] as const

export function InviteMemberDialog({ projectId, role, onAssigned }: Props) {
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

    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      await assignProjectMember(projectId, {
        email: value,
        role,
        permissions: {
          view: true,
          update: role === 'project_admin' || fields.has('update'),
          add: role === 'project_admin' || fields.has('add'),
          delete: role === 'project_admin' || fields.has('delete'),
        },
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
        submitLabel={busy ? 'Inviting…' : role === 'project_admin' ? 'Invite project admin' : 'Invite member'}
        onSubmit={submit} onChange={() => setError('')}
        onClose={() => { dialog.current?.querySelector('form')?.reset(); setEmail(''); setError('') }}>
        <label className="field">
          Workspace email
          <input name="email" type="email" required maxLength={254} autoComplete="email" disabled={busy}
            value={email} onChange={event => setEmail(event.target.value)} />
        </label>
        {role === 'member' ? (
          <fieldset className="permission-picker" disabled={busy}>
            <legend>Project permissions</legend>
            <label className="check-row"><input type="checkbox" checked disabled /> View</label>
            {extraPermissions.map(permission => (
              <label key={permission} className="check-row">
                <input type="checkbox" name={permission} /> {permission[0].toUpperCase() + permission.slice(1)}
              </label>
            ))}
          </fieldset>
        ) : <p className="panel-hint">Project admins receive all project permissions.</p>}
        <p className="panel-hint">Use the email of an active workspace member or someone with a workspace invitation.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
      </FormDialog>
    </>
  )
}