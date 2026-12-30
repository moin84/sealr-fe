import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { FormDialog } from '../../components/FormDialog'
import { ApiError } from '../../lib/http'
import { createSecret, deleteSecret, revealSecret, updateSecret, type Environment, type SecretMetadata } from './api'

type CreateProps = {
  environment: Environment
  onCreated: () => void
  onClose: () => void
}

export function AddSecretDialog({ environment, onCreated, onClose }: CreateProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const valueInput = useRef<HTMLTextAreaElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const key = String(new FormData(event.currentTarget).get('key')).trim()
    const input = valueInput.current
    if (!input) return
    if (!/^[A-Za-z_][A-Za-z0-9_]{0,127}$/.test(key)) {
      setError('Start the key with a letter or underscore. Use up to 128 letters, digits, or underscores.')
      return
    }
    if (new TextEncoder().encode(input.value).length > 65_536) {
      setError('The value must be at most 64 KB in UTF-8.')
      return
    }
    setError('')
    setBusy(true)
    try {
      await createSecret(environment.project_id, environment.id, key, input.value)
      input.value = ''
      onCreated()
      dialog.current?.close()
    } catch (error) {
      setError(error instanceof ApiError ? error.message : 'Could not save the secret.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <FormDialog dialog={dialog} title={`Add secret to ${environment.name}`}
      busy={busy} submitLabel={busy ? 'Encrypting…' : 'Save secret'} onSubmit={submit}
      onChange={() => setError('')} onClose={onClose}>
      <label className="field">
        Key
        <input name="key" className="secret-mono" placeholder="API_TOKEN" maxLength={128} required
          autoComplete="off" spellCheck={false} disabled={busy} />
      </label>
      <label className="field">
        Value
        <textarea ref={valueInput} className="secret-value-input secret-mono" rows={5}
          autoComplete="off" autoCapitalize="off" spellCheck={false} disabled={busy} />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
    </FormDialog>
  )
}

type UpdateProps = {
  environment: Environment
  secret: SecretMetadata
  onSaved: () => void
  onClose: () => void
}

export function UpdateSecretDialog({ environment, secret, onSaved, onClose }: UpdateProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const keyInput = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [original, setOriginal] = useState<{ key: string; value: string } | null>(null)
  const [error, setError] = useState('')
  const [key, setKey] = useState(secret.key)
  const [value, setValue] = useState('')

  useEffect(() => {
    const element = dialog.current
    const controller = new AbortController()
    element?.showModal()
    keyInput.current?.focus()
    revealSecret(environment.project_id, environment.id, secret.id, controller.signal).then(
      result => {
        if (controller.signal.aborted) return
        setKey(result.key)
        setValue(result.value)
        setOriginal({ key: result.key, value: result.value })
        setLoading(false)
      },
      loadError => {
        if (!controller.signal.aborted) {
          setError(loadError instanceof ApiError ? loadError.message : 'Could not load the current value.')
          setLoading(false)
        }
      },
    )
    return () => controller.abort()
  }, [environment.project_id, environment.id, secret.id])

  const hasChanges = original !== null && (original.key !== key.trim() || original.value !== value)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || loading || !original || !hasChanges) return
    const nextKey = key.trim()
    if (!/^[A-Za-z_][A-Za-z0-9_]{0,127}$/.test(nextKey)) {
      setError('Start the key with a letter or underscore. Use up to 128 letters, digits, or underscores.')
      return
    }
    if (new TextEncoder().encode(value).length > 65_536) {
      setError('The value must be at most 64 KB in UTF-8.')
      return
    }
    setError('')
    setBusy(true)
    try {
      await updateSecret(environment.project_id, environment.id, secret.id, {
        ...(nextKey !== original.key && { key: nextKey }),
        ...(value !== original.value && { value }),
      })
      onSaved()
      dialog.current?.close()
    } catch (updateError) {
      setError(updateError instanceof ApiError ? updateError.message : 'Could not update the secret.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <FormDialog dialog={dialog} title={`Update ${secret.key}`}
      busy={busy}
      submitDisabled={loading || !hasChanges}
      submitLabel={busy ? 'Encrypting…' : loading ? 'Loading…' : 'Save changes'}
      onSubmit={submit} onChange={() => setError('')} onClose={onClose}>
      <label className="field">
        Key
        <input ref={keyInput} className="secret-mono" value={key} onChange={event => setKey(event.target.value)}
          maxLength={128} required autoComplete="off" spellCheck={false} disabled={busy || loading} />
      </label>
      <label className="field">
        Value
        <textarea className="secret-value-input secret-mono" rows={5} value={value}
          onChange={event => setValue(event.target.value)}
          autoComplete="off" autoCapitalize="off" spellCheck={false} disabled={busy || loading} />
      </label>
      {loading && <p role="status">Loading current value…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </FormDialog>
  )
}

type DeleteProps = {
  environment: Environment
  secret: SecretMetadata
  onDeleted: () => void
  onClose: () => void
}

export function DeleteSecretDialog({ environment, secret, onDeleted, onClose }: DeleteProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await deleteSecret(environment.project_id, environment.id, secret.id)
      onDeleted()
      dialog.current?.close()
    } catch (deleteError) {
      setError(deleteError instanceof ApiError ? deleteError.message : 'Could not delete the secret.')
      setBusy(false)
    }
  }

  return (
    <FormDialog dialog={dialog} title={`Delete ${secret.key}`} busy={busy}
      submitLabel={busy ? 'Deleting…' : 'Delete secret'} onSubmit={confirm}
      onChange={() => setError('')} onClose={onClose}>
      <p>This removes <code className="secret-mono">{secret.key}</code> from {environment.name}. Its encrypted value stays in the change history.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
    </FormDialog>
  )
}

type RevealProps = {
  environment: Environment
  secret: SecretMetadata
  onClose: () => void
}

export function RevealSecretDialog({ environment, secret, onClose }: RevealProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [value, setValue] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [copyStatus, setCopyStatus] = useState('')

  useEffect(() => {
    const element = dialog.current
    const controller = new AbortController()
    element?.showModal()
    function hideOnBackground() {
      if (document.hidden) {
        controller.abort()
        element?.close()
      }
    }
    document.addEventListener('visibilitychange', hideOnBackground)
    revealSecret(environment.project_id, environment.id, secret.id, controller.signal).then(
      result => { if (!controller.signal.aborted) setValue(result.value) },
      error => {
        if (!controller.signal.aborted) {
          setError(error instanceof ApiError ? error.message : 'Could not reveal the secret.')
        }
      },
    )
    return () => {
      controller.abort()
      document.removeEventListener('visibilitychange', hideOnBackground)
    }
  }, [environment.project_id, environment.id, secret.id])

  async function copyValue() {
    if (value === null) return
    try {
      await navigator.clipboard.writeText(value)
      setCopyStatus('Copied to clipboard.')
    } catch {
      setCopyStatus('Could not copy. Select the value to copy it.')
    }
  }

  return (
    <dialog ref={dialog} className="form-dialog secret-reveal-dialog" aria-labelledby={titleId}
      onClose={() => { setValue(null); onClose() }}>
      <h2 id={titleId}>Secret value</h2>
      <p className="secret-reveal-key secret-mono">{secret.key}</p>
      {value === null && !error && <p role="status">Retrieving value…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {value !== null && (
        <>
          <textarea className="secret-value-input secret-mono" aria-label="Revealed secret value"
            readOnly spellCheck={false} rows={5} value={value} />
          {value === '' && <p className="secret-copy-status">This secret has an empty value.</p>}
        </>
      )}
      {copyStatus && <p className="secret-copy-status" role="status">{copyStatus}</p>}
      <div className="dialog-actions">
        <button type="button" className="button-secondary" onClick={() => dialog.current?.close()}>
          {value === null ? 'Close' : 'Hide value'}
        </button>
        {value !== null && <button type="button" className="primary" onClick={() => void copyValue()}>Copy value</button>}
      </div>
    </dialog>
  )
}
