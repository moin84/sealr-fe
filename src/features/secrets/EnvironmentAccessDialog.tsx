import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FormDialog } from '../../components/FormDialog'
import type { ProjectMember } from '../projects/api'
import { ApiError } from '../../lib/http'
import {
  getEnvironmentGrants,
  revokeEnvironmentGrant,
  setEnvironmentGrant,
  type Environment,
  type EnvironmentGrant,
} from './api'

type Access = 'none' | 'view' | 'add'

type Props = {
  environment: Environment
  members: ProjectMember[]
  onClose: () => void
}

function grantedAccess(grants: EnvironmentGrant[], userId: string): Access {
  const grant = grants.find(grant => grant.user_id === userId)
  if (!grant) return 'none'
  return grant.add ? 'add' : 'view'
}

export function EnvironmentAccessDialog({ environment, members, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [grants, setGrants] = useState<EnvironmentGrant[] | null>(null)
  const [refresh, setRefresh] = useState(0)
  const [loadError, setLoadError] = useState('')
  const [selected, setSelected] = useState('')
  const [draft, setDraft] = useState<Access | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const { project_id: projectId, id: environmentId } = environment
  const eligible = members.filter(member => member.status === 'joined' && member.role === 'member' && member.user_id)
  const member = eligible.find(member => member.user_id === selected)
  const current = grantedAccess(grants ?? [], selected)
  const access = draft ?? current
  const changed = Boolean(member && grants && draft !== null && draft !== current)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  useEffect(() => {
    let active = true
    getEnvironmentGrants(projectId, environmentId).then(
      result => { if (active) setGrants(result) },
      error => { if (active) setLoadError(error instanceof ApiError ? error.message : 'Could not load access.') },
    )
    return () => { active = false }
  }, [projectId, environmentId, refresh])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !changed) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (access === 'none') {
        await revokeEnvironmentGrant(projectId, environmentId, selected)
      } else {
        await setEnvironmentGrant(projectId, environmentId, selected, access === 'add')
      }
      setGrants(previous => [
        ...(previous ?? []).filter(grant => grant.user_id !== selected),
        ...(access === 'none' ? [] : [{ user_id: selected, add: access === 'add' }]),
      ])
      setDraft(null)
      setMessage(access === 'none' ? 'Environment access removed.' : 'Environment access saved.')
    } catch (error) {
      setError(error instanceof ApiError ? error.message : 'Could not save access.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <FormDialog dialog={dialog} title={`Access to ${environment.name}`} busy={busy}
      submitLabel={busy ? 'Saving…' : changed ? 'Save access' : undefined}
      onSubmit={submit} onClose={onClose}>
      {loadError ? (
        <div className="form-error" role="alert">
          <p>{loadError}</p>
          <button type="button" className="link-button" onClick={() => {
            setLoadError('')
            setRefresh(key => key + 1)
          }}>Retry</button>
        </div>
      ) : grants === null ? <p role="status">Loading access…</p> : eligible.length === 0 ? (
        <p className="panel-hint">Joined project members will appear here. Project admins already have access.</p>
      ) : (
        <>
          <label className="field">
            Project member
            <select disabled={busy} value={selected} onChange={event => {
              setSelected(event.target.value)
              setDraft(null)
              setMessage('')
              setError('')
            }}>
              <option value="">Choose a member</option>
              {eligible.map(member => (
                <option key={member.id} value={member.user_id ?? ''}>
                  {member.name ? `${member.name} · ${member.email}` : member.email}
                </option>
              ))}
            </select>
          </label>
          {member && (
            <label className="field">
              Environment access
              <select disabled={busy} value={access} onChange={event => {
                setDraft(event.target.value as Access)
                setMessage('')
                setError('')
              }}>
                <option value="none">No access</option>
                <option value="view">View secrets</option>
                <option value="add" disabled={!member.permissions.add}>View and add secrets</option>
              </select>
              {!member.permissions.add && (
                <span className="panel-hint">This member also needs project-level Add permission to create secrets.</span>
              )}
            </label>
          )}
        </>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="secret-copy-status" role="status">{message}</p>}
    </FormDialog>
  )
}
