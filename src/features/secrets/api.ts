import { getJson, deleteResource, getPrivateJson, patchJson, postJson, putJson } from '../../lib/http'
import type { Paginated } from '../pagination/useServerPage'

export type Environment = {
  id: string
  project_id: string
  name: string
  created_at: string
  can_add: boolean
  client_encrypted?: boolean
  managed_keys?: boolean
}

export type SecretMetadata = {
  id: string
  key: string
  created_at: string
}

export type EnvironmentGrant = { user_id: string; add: boolean }

function environments(projectId: string) {
  return `/api/projects/${encodeURIComponent(projectId)}/environments`
}

function environment(projectId: string, environmentId: string) {
  return `${environments(projectId)}/${encodeURIComponent(environmentId)}`
}

export function getEnvironments(projectId: string) {
  return getJson<Environment[]>(environments(projectId))
}

export function createEnvironment(projectId: string, name: string, clientEncrypted: boolean) {
  return postJson<Environment>(environments(projectId), { name, client_encrypted: clientEncrypted, managed_keys: clientEncrypted })
}

export function renameEnvironment(projectId: string, environmentId: string, name: string) {
  return patchJson<Environment>(environment(projectId, environmentId), { name })
}

export function getSecrets(projectId: string, environmentId: string, params: { limit?: number; offset?: number; q?: string; sort?: string } = {}) {
  const search = new URLSearchParams()
  if (params.limit !== undefined) search.set('limit', String(params.limit))
  if (params.offset !== undefined) search.set('offset', String(params.offset))
  if (params.q) search.set('q', params.q)
  if (params.sort) search.set('sort', params.sort)
  const query = search.toString()
  return getJson<Paginated<SecretMetadata>>(`${environment(projectId, environmentId)}/secrets${query ? `?${query}` : ''}`)
}

export function createSecret(projectId: string, environmentId: string, key: string, value: string) {
  return postJson<SecretMetadata>(`${environment(projectId, environmentId)}/secrets`, { key, value })
}

export type SecretUpdate = { key?: string; value?: string }

export function updateSecret(projectId: string, environmentId: string, secretId: string, update: SecretUpdate) {
  return putJson<SecretMetadata>(
    `${environment(projectId, environmentId)}/secrets/${encodeURIComponent(secretId)}`,
    update,
  )
}

export function deleteSecret(projectId: string, environmentId: string, secretId: string) {
  return deleteResource(`${environment(projectId, environmentId)}/secrets/${encodeURIComponent(secretId)}`)
}

export function revealSecret(projectId: string, environmentId: string, secretId: string, signal: AbortSignal) {
  return getPrivateJson<SecretMetadata & { value: string }>(
    `${environment(projectId, environmentId)}/secrets/${encodeURIComponent(secretId)}`,
    signal,
  )
}

export type EnvironmentDevice = {
  id: string
  user_id: string
  fingerprint: string
  approved: boolean
}

export function getEnvironmentDevices(projectId: string, environmentId: string) {
  return getJson<EnvironmentDevice[]>(`${environment(projectId, environmentId)}/devices`)
}

export function getEnvironmentGrants(projectId: string, environmentId: string) {
  return getJson<EnvironmentGrant[]>(`${environment(projectId, environmentId)}/members`)
}

export function setEnvironmentGrant(projectId: string, environmentId: string, userId: string, add: boolean) {
  return putJson<void>(`${environment(projectId, environmentId)}/members/${encodeURIComponent(userId)}`, { add })
}

export function revokeEnvironmentGrant(projectId: string, environmentId: string, userId: string) {
  return deleteResource(`${environment(projectId, environmentId)}/members/${encodeURIComponent(userId)}`)
}

export type SecretHistoryEntry = {
  id: string
  secret_id: string
  action: 'create' | 'update' | 'delete'
  actor_id: string
  actor_name: string
  actor_email: string
  changed_at: string
  previous_key: string | null
  current_key: string | null
  device_proof?: { operation: { device_id: string } }
}

export type SecretHistoryPage = { entries: SecretHistoryEntry[]; next_before?: string }
export type SecretHistoryValues = { previous_value: string | null; current_value: string | null }

export function getSecretHistory(environmentInfo: Environment, secretId: string | undefined, before: string) {
  const params = new URLSearchParams()
  if (secretId) params.set('secret_id', secretId)
  if (before) params.set('before', before)
  const query = params.size ? `?${params}` : ''
  return getJson<SecretHistoryPage>(`${environment(environmentInfo.project_id, environmentInfo.id)}/secret-history${query}`)
}

export function revealSecretHistory(environmentInfo: Environment, eventId: string, signal: AbortSignal) {
  return getPrivateJson<SecretHistoryValues>(
    `${environment(environmentInfo.project_id, environmentInfo.id)}/secret-history/${encodeURIComponent(eventId)}/values`,
    signal,
  )
}
