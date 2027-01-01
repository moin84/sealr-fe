import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FormDialog } from '../../components/FormDialog'
import type { ProjectMember } from '../projects/api'
import { ApiError } from '../../lib/http'
import {
  getEnvironmentDevices,
  getEnvironmentGrants,
  revokeEnvironmentGrant,
  setEnvironmentGrant,
  type Environment,
  type EnvironmentGrant,
  type EnvironmentDevice,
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
  const [devices, setDevices] = useState<EnvironmentDevice[] | null>(null)
  const [deviceError, setDeviceError] = useState('')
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

  useEffect(() => {
    if (!environment.managed_keys) return
    let active = true
    getEnvironmentDevices(projectId, environmentId).then(
      result => { if (active) { setDevices(result); setDeviceError('') } },
      error => { if (active) setDeviceError(error instanceof ApiError ? error.message : 'Could not load devices.') },
    )
    return () => { active = false }
  }, [environment.managed_keys, projectId, environmentId, refresh])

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
      setRefresh(key => key + 1)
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
      {environment.managed_keys && (
        <details>
          <summary>Device approvals</summary>
          <p>Confirm the fingerprint directly with the device owner before approving it in the Sealr CLI.</p>
          <button type="button" className="link-button" onClick={() => setRefresh(key => key + 1)}>Refresh devices</button>
          {deviceError ? <p role="alert">{deviceError}</p> : devices === null ? <p role="status">Loading devices…</p>
            : devices.length === 0 ? <p>No devices enrolled for members with access.</p>
            : <ul>
              {devices.map(device => (
                <li key={device.id}>
                  <p>{members.find(member => member.user_id === device.user_id)?.email ?? device.user_id}
                    {' · '}{device.approved ? 'Key available' : 'Awaiting approval'}</p>
                  <p>Device <code>{device.id}</code></p>
                  <p>Fingerprint <code style={{ overflowWrap: 'anywhere' }}>{device.fingerprint}</code></p>
                </li>
              ))}
            </ul>}
        </details>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="secret-copy-status" role="status">{message}</p>}
    </FormDialog>
  )
}
