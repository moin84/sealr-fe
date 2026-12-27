import { describe, expect, it } from 'vitest'
import { getRegisterErrors, registerSchema } from './schema'

describe('registerSchema', () => {
  it('rejects empty input', () => {
    expect(getRegisterErrors({ name: '', email: '', password: '', code: '' })).toEqual({
      name: 'Enter your name.',
      email: 'Enter your email.',
      password: 'Password must be at least 8 characters.',
      code: 'Enter your invitation code.',
    })
  })

  it('rejects a bad email', () => {
    expect(
      getRegisterErrors({ name: 'Ada', email: 'not-an-email', password: 'password123', code: 'abc' }),
    ).toEqual({
      email: 'Enter a valid email.',
    })
  })

  it('rejects a short password', () => {
    expect(
      getRegisterErrors({ name: 'Ada', email: 'ada@example.com', password: 'short', code: 'abc' }),
    ).toEqual({
      password: 'Password must be at least 8 characters.',
    })
  })

  it('rejects a password under 8 bytes even when it has 8 characters', () => {
    // Each emoji is 4 bytes. 8 emojis are 8 characters, but 32 bytes.
    // '\u00e9' is 2 bytes. 3 of them are 6 bytes.
    expect(
      getRegisterErrors({
        name: 'Ada',
        email: 'ada@example.com',
        password: '\u00e9'.repeat(3),
        code: 'abc',
      }),
    ).toEqual({
      password: 'Password must be at least 8 characters.',
    })
  })

  it('accepts a password with 4 two-byte characters (8 bytes)', () => {
    expect(
      getRegisterErrors({
        name: 'Ada',
        email: 'ada@example.com',
        password: '\u00e9'.repeat(4),
        code: 'abc',
      }),
    ).toEqual({})
  })

  it('rejects a password over 72 bytes', () => {
    // 'é' is 2 bytes in UTF-8. 37 of them are 74 bytes but only 37 characters.
    expect(
      getRegisterErrors({
        name: 'Ada',
        email: 'ada@example.com',
        password: 'é'.repeat(37),
        code: 'abc',
      }),
    ).toEqual({
      password: 'Password must be at most 72 bytes.',
    })
  })

  it('accepts a password with multibyte text up to 72 bytes', () => {
    // 'é' is 2 bytes in UTF-8. 36 of them are 72 bytes.
    expect(
      getRegisterErrors({
        name: 'Ada',
        email: 'ada@example.com',
        password: 'é'.repeat(36),
        code: 'abc',
      }),
    ).toEqual({})
  })

  it('rejects a whitespace-only code', () => {
    expect(
      getRegisterErrors({ name: 'Ada', email: 'ada@example.com', password: 'password123', code: '   ' }),
    ).toEqual({
      code: 'Enter your invitation code.',
    })
  })

  it('accepts good input', () => {
    expect(
      getRegisterErrors({ name: 'Ada', email: 'ada@example.com', password: 'password123', code: 'abc' }),
    ).toEqual({})
  })

  it('trims spaces from name, email, and code', () => {
    const result = registerSchema.parse({
      name: '  Ada  ',
      email: '  ada@example.com ',
      password: 'password123',
      code: '  abc  ',
    })
    expect(result).toEqual({
      name: 'Ada',
      email: 'ada@example.com',
      password: 'password123',
      code: 'abc',
    })
  })
})
