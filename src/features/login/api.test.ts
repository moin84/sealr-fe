import { afterEach, describe, expect, it, vi } from 'vitest'
import { login } from './api'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('login', () => {
  it('returns the user when the server says 200', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ user: { name: 'Demo', email: 'demo@example.com' } }), {
        status: 200,
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const user = await login({ email: 'demo@example.com', password: 'password123' })

    expect(user).toEqual({ name: 'Demo', email: 'demo@example.com' })
    expect(fetchMock).toHaveBeenCalledWith('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'demo@example.com', password: 'password123' }),
    })
  })

  it('uses the backend message when the server says 401', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: 'invalid_credentials',
            message: 'Email or password is incorrect.',
          }),
          { status: 401 },
        ),
      ),
    )

    await expect(login({ email: 'demo@example.com', password: 'wrong' })).rejects.toThrow(
      'Email or password is incorrect.',
    )
  })

  it('uses the backend message when the server says 400', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ error: 'invalid_request', message: 'Email and password are required.' }),
          { status: 400 },
        ),
      ),
    )

    await expect(login({ email: '', password: '' })).rejects.toThrow(
      'Email and password are required.',
    )
  })

  it('shows a fallback message when the server fails without a message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })))

    await expect(login({ email: 'demo@example.com', password: 'password123' })).rejects.toThrow(
      'Something went wrong. Try again later.',
    )
  })

  it('shows a message when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    await expect(login({ email: 'demo@example.com', password: 'password123' })).rejects.toThrow(
      'Cannot reach the server. Try again later.',
    )
  })
})
