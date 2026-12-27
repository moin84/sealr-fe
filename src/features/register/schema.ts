// Signup rules. The invitation code can come from the URL or the form.
import { z } from 'zod'
import { getFieldErrors } from '../../lib/zodErrors'

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter your name.')
    .max(100, 'Name must be at most 100 characters.'),
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email.')
    .pipe(z.email('Enter a valid email.')),
  // The backend checks the password length in bytes, not characters.
  // Count bytes here too, so the form and the server agree.
  password: z
    .string()
    .refine(
      (value) => new TextEncoder().encode(value).length >= 8,
      'Password must be at least 8 characters.',
    )
    .refine(
      (value) => new TextEncoder().encode(value).length <= 72,
      'Password must be at most 72 bytes.',
    ),
  code: z.string().trim().min(1, 'Enter your invitation code.'),
})

export type RegisterInput = z.infer<typeof registerSchema>

export function getRegisterErrors(input: unknown): Record<string, string> {
  return getFieldErrors(registerSchema, input)
}