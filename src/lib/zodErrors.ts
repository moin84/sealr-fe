import type { ZodType } from 'zod'

// Runs a Zod schema and returns { field: firstMessage }.
// An empty object means the input is valid.
export function getFieldErrors(schema: ZodType, input: unknown): Record<string, string> {
  const result = schema.safeParse(input)
  if (result.success) return {}

  const errors: Record<string, string> = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0]
    if (typeof field === 'string' && !errors[field]) {
      errors[field] = issue.message
    }
  }
  return errors
}

// Returns a copy of the errors with one field removed.
// Use it when the user edits a field, so its error disappears.
export function clearFieldError(
  errors: Record<string, string>,
  field: string,
): Record<string, string> {
  if (!(field in errors)) return errors
  const next = { ...errors }
  delete next[field]
  return next
}
