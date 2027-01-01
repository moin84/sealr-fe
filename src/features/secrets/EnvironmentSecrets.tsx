import { useEffect, useState } from 'react'
import { ApiError } from '../../lib/http'
import type { ProjectMember } from '../projects/api'
import { EnvironmentAccessDialog } from './EnvironmentAccessDialog'
import { AddSecretDialog, DeleteSecretDialog, RevealSecretDialog, UpdateSecretDialog } from './SecretDialogs'
import { SecretHistoryDialog } from './SecretHistoryDialog'
import { getSecrets, type Environment, type SecretMetadata } from './api'
import type { SecretSort } from './sortSecrets'
import { Pagination } from '../../components/Pagination'
import { useServerPage } from '../../features/pagination/useServerPage'

type Props = {
  environment: Environment
  canManage: boolean
  members: ProjectMember[]
  onRename: () => void
}

const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
const compactDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'short' })

export function EnvironmentSecrets({ environment, canManage, members, onRename }: Props) {
  const [items, setItems] = useState<SecretMetadata[] | null>(null)
  const [total, setTotal] = useState(0)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SecretSort>({ field: 'key', direction: 'ascending' })
  const [adding, setAdding] = useState(false)
  const [managing, setManaging] = useState(false)
  const [revealed, setRevealed] = useState<SecretMetadata | null>(null)
  const [editing, setEditing] = useState<SecretMetadata | null>(null)
  const [deleting, setDeleting] = useState<SecretMetadata | null>(null)
  const [history, setHistory] = useState<SecretMetadata | 'environment' | null>(null)
  const [notice, setNotice] = useState('')
  const { project_id: projectId, id: environmentId } = environment

  const apiSort = sort.field === 'key'
    ? (sort.direction === 'ascending' ? 'key-asc' : 'key-desc')
    : (sort.direction === 'ascending' ? 'created-asc' : 'created-desc')
  const filterKey = `${query}\u0000${apiSort}\u0000${refresh}`
  const { page, pageCount, offset, setPage } = useServerPage(total, 20, filterKey)

  useEffect(() => {
    let active = true
    getSecrets(projectId, environmentId, { limit: 20, offset, q: query, sort: apiSort }).then(
      result => {
        if (!active) return
        setItems(result.items)
        setTotal(result.total)
        setError('')
      },
      error => {
        if (!active) return
        setItems(null)
        setError(error instanceof ApiError ? error.message : 'Could not load secrets.')
      },
    )
    return () => { active = false }
  }, [projectId, environmentId, page, offset, query, apiSort, refresh])

  const search = query.trim().toLowerCase()
  const useWebValues = !environment.client_encrypted

  function sortBy(field: SecretSort['field']) {
    setSort(previous => ({
      field,
      direction: previous.field === field
        ? (previous.direction === 'ascending' ? 'descending' : 'ascending')
        : (field === 'key' ? 'ascending' : 'descending'),
    }))
  }

  function sortMark(field: SecretSort['field']) {
    if (field !== sort.field) return '↕'
    return sort.direction === 'ascending' ? '↑' : '↓'
  }

  return (
    <section className="secrets-content" aria-label={`Secrets in ${environment.name}`}>
      <header className="secrets-content-header">
        <div>
          <h2>{environment.name}</h2>
          {items !== null && <p>{total} {total === 1 ? 'secret' : 'secrets'}</p>}
        </div>
        <div className="secrets-actions">
          <button type="button" className="button-secondary" aria-haspopup="dialog"
            onClick={() => setHistory('environment')}>History</button>
          {canManage && (
            <>
              <button type="button" className="button-secondary" aria-haspopup="dialog" onClick={onRename}>Rename</button>
              <button type="button" className="button-secondary" aria-haspopup="dialog" onClick={() => setManaging(true)}>Manage access</button>
            </>
          )}
          {environment.can_add && useWebValues && (
            <button type="button" className="primary" aria-haspopup="dialog" onClick={() => setAdding(true)}>Add secret</button>
          )}
        </div>
      </header>

      {!useWebValues && <p className="secrets-state">Use the Sealr CLI with an approved key to manage secret values.</p>}
      {notice && <p className="secret-save-notice" role="status">{notice}</p>}
      {error && (
        <div className="secrets-state form-error" role="alert">
          <p>{error}</p>
          <button type="button" className="link-button" onClick={() => {
            setError('')
            setRefresh(key => key + 1)
          }}>Retry</button>
        </div>
      )}
      {items === null && !error && <p className="secrets-state" role="status">Loading secrets…</p>}
      {items !== null && total === 0 && (
        <div className="secrets-empty">
          <h3>{search ? 'No matching keys' : 'No secrets yet'}</h3>
          <p>{search
            ? 'Try a different key filter.'
            : environment.can_add && useWebValues ? 'Add a key and value to this environment.' : 'Secrets will appear here when a writer adds them.'}</p>
          {search && <button type="button" className="link-button" onClick={() => setQuery('')}>Clear filter</button>}
        </div>
      )}
      {items !== null && total > 0 && (
        <>
          <div className="secrets-filter">
            <input type="search" aria-label="Filter secret keys" placeholder="Filter by key…" value={query}
              onChange={event => setQuery(event.target.value)} />
            {search && <span role="status">{total} matching</span>}
          </div>
          <div className="secrets-table-wrap">
            <table className="secrets-table" role="table" aria-label="Secrets">
              <thead role="rowgroup">
                <tr role="row">
                  <th role="columnheader" scope="col" aria-sort={sort.field === 'key' ? sort.direction : undefined}>
                    <button type="button" onClick={() => sortBy('key')}>Key <span aria-hidden="true">{sortMark('key')}</span></button>
                  </th>
                  <th role="columnheader" scope="col" aria-sort={sort.field === 'created_at' ? sort.direction : undefined}>
                    <button type="button" onClick={() => sortBy('created_at')}>Created <span aria-hidden="true">{sortMark('created_at')}</span></button>
                  </th>
                  <th role="columnheader" scope="col">Value</th>
                  <th role="columnheader" scope="col">Actions</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {items.map(secret => (
                  <tr role="row" key={secret.id}>
                    <th role="rowheader" scope="row"><code className="secret-key secret-mono">{secret.key}</code></th>
                    <td role="cell">
                      <time dateTime={secret.created_at} title={date.format(new Date(secret.created_at))}>
                        <span className="secret-date-full">{date.format(new Date(secret.created_at))}</span>
                        <span className="secret-date-compact">{compactDate.format(new Date(secret.created_at))}</span>
                      </time>
                    </td>
                    <td role="cell">
                      {useWebValues ? (
                        <button type="button" className="secret-reveal-button" aria-haspopup="dialog"
                          aria-label={`Reveal value for ${secret.key}`} onClick={() => setRevealed(secret)}>
                          Reveal value
                        </button>
                      ) : 'Encrypted on device'}
                    </td>
                    <td role="cell">
                      <div className="secret-row-actions">
                        <button type="button" className="secret-row-action" aria-haspopup="dialog"
                          aria-label={`History for ${secret.key}`} onClick={() => setHistory(secret)}>History</button>
                        {environment.can_add && useWebValues && (
                          <>
                            <button type="button" className="secret-row-action" aria-haspopup="dialog"
                              aria-label={`Edit ${secret.key}`} onClick={() => setEditing(secret)}>Edit</button>
                            <button type="button" className="secret-row-action danger" aria-haspopup="dialog"
                              aria-label={`Delete ${secret.key}`} onClick={() => setDeleting(secret)}>Delete</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pageCount={pageCount} total={total}
            start={total === 0 ? 0 : offset + 1} end={Math.min(offset + 20, total)}
            onChange={setPage} label="Secrets" />
        </>
      )}

      {history && <SecretHistoryDialog environment={environment} canReveal={canManage && useWebValues}
        secret={history === 'environment' ? undefined : history} onClose={() => setHistory(null)} />}
      {adding && <AddSecretDialog environment={environment} onClose={() => setAdding(false)}
        onCreated={() => {
          setNotice('Secret saved.')
          setQuery('')
          setRefresh(key => key + 1)
        }} />}
      {managing && <EnvironmentAccessDialog environment={environment} members={members} onClose={() => setManaging(false)} />}
      {revealed && <RevealSecretDialog environment={environment} secret={revealed} onClose={() => setRevealed(null)} />}
      {editing && <UpdateSecretDialog environment={environment} secret={editing} onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null)
          setNotice('Secret updated.')
          setQuery('')
          setRefresh(key => key + 1)
        }} />}
      {deleting && <DeleteSecretDialog environment={environment} secret={deleting} onClose={() => setDeleting(null)}
        onDeleted={() => {
          setDeleting(null)
          setNotice('Secret deleted.')
          setRefresh(key => key + 1)
        }} />}
    </section>
  )
}
