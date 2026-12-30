import { useRef, useState, type FormEvent } from 'react'
import { createWorkspaceInvitation, type WorkspaceInvitation } from '../features/invitations/api'
import { ApiError } from '../lib/http'
import { FormDialog } from './FormDialog'

export function WorkspaceInvitationDialog({ onInvited }: { onInvited: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [invitation, setInvitation] = useState<WorkspaceInvitation | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || invitation) return
    const email = String(new FormData(event.currentTarget).get('email')).trim()
    setBusy(true)
    setError('')
    try {
      setInvitation(await createWorkspaceInvitation(email))
      onInvited()
    } catch (error) {
      setError(error instanceof ApiError ? error.message : 'Cannot create the invitation. Try again later.')
    } finally {
      setBusy(false)
    }
  }

  async function copyLink() {
    if (!invitation) return
    try {
      await navigator.clipboard.writeText(invitation.link)
      setCopied(true)
      setError('')
    } catch {
      setError('Select and copy the invitation link from the field.')
    }
  }

  return (
    <>
      <button type="button" className="primary" aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}>
        Invite to Sealr
      </button>
      <FormDialog dialog={dialog} title={invitation ? 'Workspace invitation' : 'Invite to Sealr'}
        busy={busy} submitLabel={invitation ? undefined : busy ? 'Creating…' : 'Create invitation'}
        onSubmit={submit} onChange={() => setError('')} onClose={() => {
          setInvitation(null)
          setCopied(false)
          setError('')
        }}>
        {invitation ? (
          <div className="invite-result">
            <p>Share this single-use link privately with {invitation.email}. It expires {new Date(invitation.expires_at).toLocaleString()}.</p>
            <input className="invite-code" aria-label="Invitation link" value={invitation.link}
              readOnly onFocus={event => event.currentTarget.select()} />
            <button type="button" className="link-button" onClick={() => void copyLink()}>
              {copied ? 'Copied' : 'Copy link'}
            </button>
          </div>
        ) : (
          <>
            <label className="field">
              Email
              <input name="email" type="email" autoComplete="email" required maxLength={254} disabled={busy} />
            </label>
            <p className="panel-hint">Assign projects from the workspace Members view or each project’s Members tab. Creating a new link replaces any pending link for this email.</p>
          </>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
      </FormDialog>
    </>
  )
}
