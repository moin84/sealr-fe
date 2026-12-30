import { useEffect, useState } from 'react'
import { ApiError } from '../../lib/http'
import type { ProjectMember } from '../projects/api'
import { EnvironmentNameDialog } from './EnvironmentNameDialog'
import { EnvironmentSecrets } from './EnvironmentSecrets'
import { getEnvironments, type Environment } from './api'
import './secrets.css'

type Props = {
  projectId: string
  canManage: boolean
  members: ProjectMember[]
}

export function ProjectSecretsPanel({ projectId, canManage, members }: Props) {
  const [environments, setEnvironments] = useState<Environment[] | null>(null)
  const [selectedId, setSelectedId] = useState('')
  const [error, setError] = useState<ApiError | null>(null)
  const [refresh, setRefresh] = useState(0)
  const [edit, setEdit] = useState<'new' | 'rename' | null>(null)

  useEffect(() => {
    let active = true
    getEnvironments(projectId).then(
      result => { if (active) { setEnvironments(result); setError(null) } },
      error => {
        if (active) setError(error instanceof ApiError ? error : new ApiError('Could not load environments.'))
      },
    )
    return () => { active = false }
  }, [projectId, refresh])

  if (error?.status === 403) {
    return (
      <div className="secrets-empty secrets-panel-empty">
        <h2>Project member access required</h2>
        <p>Secrets are available to authorized members of this project.</p>
      </div>
    )
  }
  if (error) {
    return (
      <div className="form-error" role="alert">
        <p>{error.message}</p>
        <button type="button" className="link-button" onClick={() => {
          setError(null)
          setRefresh(key => key + 1)
        }}>Retry</button>
      </div>
    )
  }
  if (environments === null) return <p className="loading" role="status">Loading environments…</p>

  const selected = environments.find(environment => environment.id === selectedId) ?? environments[0]

  function saveEnvironment(environment: Environment) {
    setEnvironments(previous => [
      ...(previous ?? []).filter(entry => entry.id !== environment.id),
      environment,
    ].sort((left, right) => left.name.localeCompare(right.name)))
    setSelectedId(environment.id)
  }

  return (
    <div className="secrets-panel">
      <aside className="secrets-environments" aria-labelledby="secrets-environment-heading">
        <div className="secrets-environment-heading">
          <h2 id="secrets-environment-heading">Environments</h2>
          {canManage && (
            <button type="button" className="secrets-new-environment" aria-label="New environment" aria-haspopup="dialog" onClick={() => setEdit('new')}>
              <span aria-hidden="true">+</span> New
            </button>
          )}
        </div>
        <ul className="secrets-environment-list">
          {environments.map(environment => (
            <li key={environment.id}>
              <button type="button" aria-pressed={environment.id === selected?.id} onClick={() => setSelectedId(environment.id)}>
                <span className="secrets-environment-indicator" aria-hidden="true" />
                <span>{environment.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {selected ? (
        <EnvironmentSecrets key={selected.id} environment={selected} canManage={canManage}
          members={members} onRename={() => setEdit('rename')} />
      ) : (
        <div className="secrets-empty secrets-content">
          <h2>{canManage ? 'Create your first environment' : 'No environments available'}</h2>
          <p>{canManage
            ? 'Group secrets by where they’re used, such as development, staging, or production.'
            : 'Ask a project admin for access to an environment.'}</p>
          {canManage && <button type="button" className="primary" aria-haspopup="dialog" onClick={() => setEdit('new')}>New environment</button>}
        </div>
      )}

      {edit && <EnvironmentNameDialog projectId={projectId} environment={edit === 'rename' ? selected : undefined}
        onSaved={saveEnvironment} onClose={() => setEdit(null)} />}
    </div>
  )
}
