import { useState, type FormEvent, type RefObject } from 'react'
import { updatePassword } from '../features/session/api'
import { ApiError } from '../lib/http'
import { Field } from './Field'
import { FormDialog } from './FormDialog'

export function UpdatePasswordDialog({ dialog }: { dialog: RefObject<HTMLDialogElement | null> }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  function resetForm() {
    setCurrentPassword('')
    setNewPassword('')
    setSuccess(false)
    setError('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || success || !currentPassword || !newPassword) return
    setBusy(true)
    setError('')
    try {
      await updatePassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setSuccess(true)
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : 'Cannot update your password. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <FormDialog
      dialog={dialog}
      title="Update password"
      busy={busy}
      submitLabel={success ? undefined : busy ? 'Updating…' : 'Update password'}
      submitDisabled={!currentPassword || !newPassword}
      onSubmit={handleSubmit}
      onClose={resetForm}
    >
      {success ? (
        <p role="status">Password updated. Other sessions have been signed out.</p>
      ) : (
        <>
          <Field label="Current password" type="password" autoComplete="current-password" revealable value={currentPassword} disabled={busy} onChange={setCurrentPassword} />
          <Field label="New password" type="password" autoComplete="new-password" revealable value={newPassword} disabled={busy} onChange={setNewPassword} />
          {error && <p className="form-error" role="alert">{error}</p>}
        </>
      )}
    </FormDialog>
  )
}
