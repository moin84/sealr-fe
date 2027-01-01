import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FormDialog } from '../../components/FormDialog'
import { ApiError } from '../../lib/http'
import { createEnvironment, renameEnvironment, type Environment } from './api'

type Props = {
  projectId: string
  environment?: Environment
  onSaved: (environment: Environment) => void
  onClose: () => void
}

export function EnvironmentNameDialog({ projectId, environment, onSaved, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim().toLowerCase()
    if (!/^[a-z0-9][a-z0-9_-]{0,62}$/.test(name)) {
      setError('Start with a letter or digit. Use up to 63 letters, digits, hyphens, or underscores.')
      return
    }
    setError('')
    setBusy(true)
    try {
      const result = environment
        ? await renameEnvironment(projectId, environment.id, name)
        : await createEnvironment(projectId, name, form.has('clientEncrypted'))
      onSaved(result)
      dialog.current?.close()
    } catch (error) {
      setError(error instanceof ApiError ? error.message : 'Could not save the environment.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <FormDialog dialog={dialog} title={environment ? 'Rename environment' : 'New environment'}
      busy={busy} submitLabel={busy ? 'Saving…' : environment ? 'Save name' : 'Create environment'}
      onSubmit={submit} onClose={onClose} onChange={() => setError('')}>
      <label className="field">
        Environment name
        <input name="name" defaultValue={environment?.name} placeholder="e.g. staging" required
          maxLength={63} autoComplete="off" spellCheck={false} disabled={busy} />
      </label>
      {!environment && (
        <label>
          <input type="checkbox" name="clientEncrypted" defaultChecked disabled={busy} />
          {' '}Client-side encryption. Use the CLI for secret values.
        </label>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </FormDialog>
  )
}
