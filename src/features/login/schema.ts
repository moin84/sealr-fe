// Login rules. One schema checks the form input.
// This file has no React, no DOM, no fetch. Easy to test.
import { z } from 'zod'
import { getFieldErrors } from '../../lib/zodErrors'

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email.')
    .pipe(z.email('Enter a valid email.')),
  password: z.string().min(1, 'Enter your password.'),
})

export type LoginInput = z.infer<typeof loginSchema>

// Returns field errors that the form can show.
// An empty object means the input is valid.
export function getLoginErrors(input: unknown): Record<string, string> {
  return getFieldErrors(loginSchema, input)
}
