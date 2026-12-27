// Server call for invitation signup. No React and no DOM in this file.
import { postJson } from '../../lib/http'
import type { User } from '../../lib/user'

export type SignupInput = {
  name: string
  email: string
  password: string
  code: string
}

export async function register(input: SignupInput): Promise<User> {
  const data = await postJson<{ user: User }>('/api/register', input)
  return data.user
}
