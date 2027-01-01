import { useEffect, useId, useRef, useState } from 'react'
import { ApiError } from '../../lib/http'
import { getSecretHistory, revealSecretHistory, type Environment, type SecretHistoryPage, type SecretHistoryValues, type SecretMetadata } from './api'

type Props = {
  environment: Environment
  secret?: SecretMetadata
  canReveal: boolean
  onClose: () => void
}

const changedAt = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const actionLabels = { create: 'Added', update: 'Updated', delete: 'Deleted' }

export function SecretHistoryDialog({ environment, secret, canReveal, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [page, setPage] = useState<SecretHistoryPage | null>(null)
  const [cursor, setCursor] = useState('')
  const [retry, setRetry] = useState(0)
  const [error, setError] = useState('')
  const [revealedId, setRevealedId] = useState<string | null>(null)
  const secretId = secret?.id

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    function closeOnBackground() {
      if (document.hidden) element?.close()
    }
    document.addEventListener('visibilitychange', closeOnBackground)
    return () => document.removeEventListener('visibilitychange', closeOnBackground)
  }, [])

  useEffect(() => {
    let active = true
    getSecretHistory(environment, secretId, cursor).then(
      result => { if (active) setPage(result) },
      error => {
        if (active) setError(error instanceof ApiError ? error.message : 'Could not load history.')
      },
    )
    return () => { active = false }
  }, [environment, secretId, cursor, retry])

  function navigate(before: string) {
    setRevealedId(null)
    setPage(null)
    setError('')
    setCursor(before)
  }

  return (
    <dialog className="form-dialog secret-history-dialog" ref={dialog} aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId}>{secret ? `History for ${secret.key}` : `Secret history for ${environment.name}`}</h2>
      {error && (
        <div role="alert" className="form-error">
          <p>{error}</p>
          <button type="button" className="link-button" onClick={() => { setError(''); setRetry(count => count + 1) }}>Retry</button>
        </div>
      )}
      {!page && !error && <p role="status">Loading history…</p>}
      {page?.entries.length === 0 && <p>No changes recorded yet.</p>}
      {page && page.entries.length > 0 && (
        <ol className="secret-history-list">
          {page.entries.map(entry => (
            <li key={entry.id}>
              <div className="secret-history-summary">
                <strong>{actionLabels[entry.action]}</strong>
                <time dateTime={entry.changed_at}>{changedAt.format(new Date(entry.changed_at))}</time>
              </div>
              <p className="secret-history-author">{entry.actor_name} ({entry.actor_email})</p>
              <dl className="secret-history-keys">
                <div><dt>Before</dt><dd>{entry.previous_key === null ? 'No secret' : <code className="secret-mono">{entry.previous_key}</code>}</dd></div>
                <div><dt>After</dt><dd>{entry.current_key === null ? 'No secret' : <code className="secret-mono">{entry.current_key}</code>}</dd></div>
                {entry.device_proof && <div><dt>Signing device</dt><dd><code className="secret-mono">{entry.device_proof.operation.device_id}</code></dd></div>}
              </dl>
              {canReveal && (
                <button type="button" className="secret-row-action" aria-expanded={revealedId === entry.id}
                  onClick={() => setRevealedId(revealedId === entry.id ? null : entry.id)}>
                  {revealedId === entry.id ? 'Hide values' : 'Reveal values'}
                </button>
              )}
              {canReveal && revealedId === entry.id && <HistoricalValues environment={environment} eventId={entry.id} />}
            </li>
          ))}
        </ol>
      )}
      <div className="dialog-actions secret-history-actions">
        {cursor && <button type="button" className="button-secondary" onClick={() => navigate('')}>Newest</button>}
        {page?.next_before && <button type="button" className="button-secondary" onClick={() => navigate(page.next_before ?? '')}>Older changes</button>}
        <button type="button" className="button-secondary" onClick={() => dialog.current?.close()}>Close</button>
      </div>
    </dialog>
  )
}

function HistoricalValues({ environment, eventId }: { environment: Environment; eventId: string }) {
  const [values, setValues] = useState<SecretHistoryValues | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    revealSecretHistory(environment, eventId, controller.signal).then(
      result => { if (!controller.signal.aborted) setValues(result) },
      error => {
        if (!controller.signal.aborted) setError(error instanceof ApiError ? error.message : 'Could not reveal historical values.')
      },
    )
    return () => controller.abort()
  }, [environment, eventId])

  if (error) return <p className="form-error" role="alert">{error}</p>
  if (!values) return <p role="status">Retrieving values…</p>
  return (
    <div className="secret-history-keys">
      <HistoricalValue label="Previous value" value={values.previous_value} />
      <HistoricalValue label="New value" value={values.current_value} />
    </div>
  )
}

function HistoricalValue({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="field">
      {value === null ? <p>{label} · No secret</p> : (
        <label>
          {label}
          {value === '' && <span> (empty)</span>}
          <textarea className="secret-value-input secret-mono" rows={3} value={value} readOnly spellCheck={false} />
        </label>
      )}
    </div>
  )
}
