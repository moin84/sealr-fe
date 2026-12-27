import { afterEach, describe, expect, it, vi } from 'vitest'
import { register } from './api'

afterEach(() => {
  vi.unstubAllGlobals()
})

const input = {
  name: 'Ada',
  email: 'ada@example.com',
  password: 'password123',
  code: 'abc',
}

describe('register', () => {
  it('returns the user when the server says 201', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ user: { name: 'Ada', email: 'ada@example.com' } }), {
        status: 201,
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const user = await register(input)

    expect(user).toEqual({ name: 'Ada', email: 'ada@example.com' })
    expect(fetchMock).toHaveBeenCalledWith('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
  })

  it('uses the backend message when the email already exists', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: 'email_exists',
            message: 'An account with this email already exists.',
          }),
          { status: 409 },
        ),
      ),
    )

    await expect(register(input)).rejects.toThrow('An account with this email already exists.')
  })

  it('uses the backend message when the code is not valid', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: 'setup_required',
            message: 'Signup is invalid, expired, or requires a valid invitation code.',
          }),
          { status: 403 },
        ),
      ),
    )

    await expect(register(input)).rejects.toThrow(
      'Signup is invalid, expired, or requires a valid invitation code.',
    )
  })

  it('shows a message when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    await expect(register(input)).rejects.toThrow('Cannot reach the server. Try again later.')
  })
})
