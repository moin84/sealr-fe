import { describe, expect, it } from 'vitest'
import { getLoginErrors, loginSchema } from './schema'

describe('loginSchema', () => {
  it('rejects empty input', () => {
    expect(getLoginErrors({ email: '', password: '' })).toEqual({
      email: 'Enter your email.',
      password: 'Enter your password.',
    })
  })

  it('rejects a bad email', () => {
    expect(getLoginErrors({ email: 'not-an-email', password: 'secret' })).toEqual({
      email: 'Enter a valid email.',
    })
  })

  it('accepts a good email and password', () => {
    expect(getLoginErrors({ email: 'demo@example.com', password: 'password123' })).toEqual({})
  })

  it('trims spaces from the email', () => {
    const result = loginSchema.parse({ email: '  demo@example.com ', password: 'password123' })
    expect(result.email).toBe('demo@example.com')
  })
})
