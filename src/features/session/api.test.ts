import { afterEach, describe, expect, it, vi } from 'vitest'
import { getCurrentUser, logout } from './api'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('getCurrentUser', () => {
  it('returns the user when the server says 200', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ user: { name: 'Ada', email: 'ada@example.com' } }), {
          status: 200,
        }),
      ),
    )

    await expect(getCurrentUser()).resolves.toEqual({ name: 'Ada', email: 'ada@example.com' })
  })

  it('returns null when the server says 401', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: 'unauthorized', message: 'Authentication required.' }), {
          status: 401,
        }),
      ),
    )

    await expect(getCurrentUser()).resolves.toBeNull()
  })

  it('returns null when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    await expect(getCurrentUser()).resolves.toBeNull()
  })
})

describe('logout', () => {
  it('sends POST /api/session/logout', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ status: 'logged_out' }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await logout()

    expect(fetchMock).toHaveBeenCalledWith('/api/session/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    })
  })

  it('shows a message when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    await expect(logout()).rejects.toThrow('Cannot reach the server. Try again later.')
  })
})
