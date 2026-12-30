import { afterEach, describe, expect, it, vi } from 'vitest'
import { deleteSecret, renameEnvironment, revealSecret, revokeEnvironmentGrant, setEnvironmentGrant, updateSecret, type SecretMetadata } from './api'
import { sortSecrets } from './sortSecrets'

afterEach(() => vi.unstubAllGlobals())

describe('secret list sorting', () => {
  const entries: SecretMetadata[] = [
    { id: '1', key: 'TOKEN_10', created_at: '2026-12-28T10:00:00Z' },
    { id: '2', key: 'TOKEN_2', created_at: '2026-12-28T11:00:00Z' },
    { id: '3', key: 'TOKEN_1', created_at: '2026-12-28T10:00:00Z' },
  ]

  it('sorts naturally by key or timestamp without modifying the metadata response', () => {
    expect(sortSecrets(entries, { field: 'key', direction: 'ascending' }).map(e => e.id)).toEqual(['3', '2', '1'])
    expect(sortSecrets(entries, { field: 'key', direction: 'descending' }).map(e => e.id)).toEqual(['1', '2', '3'])
    expect(sortSecrets(entries, { field: 'created_at', direction: 'descending' }).map(e => e.id)).toEqual(['2', '3', '1'])
    expect(sortSecrets(entries, { field: 'created_at', direction: 'ascending' }).map(e => e.id)).toEqual(['3', '1', '2'])
    expect(entries.map(e => e.id)).toEqual(['1', '2', '3'])
  })
})

describe('environment and secret requests', () => {
  const scope = '/api/projects/project-a/environments/env-a'

  it('patches the name without changing the environment identifier', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ id: 'env-a', name: 'production' }))
    vi.stubGlobal('fetch', fetch)
    await expect(renameEnvironment('project-a', 'env-a', 'production')).resolves.toMatchObject({ id: 'env-a', name: 'production' })
    expect(fetch).toHaveBeenCalledWith(scope, expect.objectContaining({
      method: 'PATCH',
      body: '{"name":"production"}',
    }))
  })

  it('keeps sensitive responses out of shared pending reads and browser cache', async () => {
    const fetch = vi.fn(() => Promise.resolve(Response.json({ value: 'browser-fixture' })))
    vi.stubGlobal('fetch', fetch)
    const first = new AbortController()
    const second = new AbortController()
    await Promise.all([
      revealSecret('project-a', 'env-a', 'secret-a', first.signal),
      revealSecret('project-a', 'env-a', 'secret-a', second.signal),
    ])
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(fetch).toHaveBeenCalledWith(scope + '/secrets/secret-a', { cache: 'no-store', signal: first.signal })
    expect(fetch).toHaveBeenCalledWith(scope + '/secrets/secret-a', { cache: 'no-store', signal: second.signal })
  })

  it('handles empty responses when setting or removing access', async () => {
    const fetch = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })))
    vi.stubGlobal('fetch', fetch)
    await expect(setEnvironmentGrant('project-a', 'env-a', 'member-a', false)).resolves.toBeUndefined()
    await expect(revokeEnvironmentGrant('project-a', 'env-a', 'member-a')).resolves.toBeUndefined()
    expect(fetch).toHaveBeenCalledWith(scope + '/members/member-a', expect.objectContaining({
      method: 'PUT', body: '{"add":false}',
    }))
    expect(fetch).toHaveBeenCalledWith(scope + '/members/member-a', { method: 'DELETE' })
  })

  it('updates and deletes a secret through its resource path', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ id: 'secret-a', key: 'NEW_KEY', created_at: '2026-12-28T10:00:00Z' }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetch)
    await expect(updateSecret('project-a', 'env-a', 'secret-a', { key: 'NEW_KEY', value: 'updated' }))
      .resolves.toMatchObject({ id: 'secret-a', key: 'NEW_KEY' })
    expect(fetch).toHaveBeenNthCalledWith(1, scope + '/secrets/secret-a', expect.objectContaining({
      method: 'PUT',
      body: '{"key":"NEW_KEY","value":"updated"}',
    }))
    await expect(deleteSecret('project-a', 'env-a', 'secret-a')).resolves.toBeUndefined()
    expect(fetch).toHaveBeenNthCalledWith(2, scope + '/secrets/secret-a', expect.objectContaining({ method: 'DELETE' }))
  })

  it('sends only the provided fields on a partial update', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ id: 'secret-a', key: 'KEEP', created_at: '2026-12-28T10:00:00Z' }))
    vi.stubGlobal('fetch', fetch)
    await updateSecret('project-a', 'env-a', 'secret-a', { value: 'new value' })
    expect(fetch).toHaveBeenCalledWith(scope + '/secrets/secret-a', expect.objectContaining({
      method: 'PUT',
      body: '{"value":"new value"}',
    }))
  })
})
