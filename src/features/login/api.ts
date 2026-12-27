// Login call. Uses POST /api/session. The server sets the session cookie.
import { postJson } from '../../lib/http'
import type { User } from '../../lib/user'

export type Credentials = {
  email: string
  password: string
}

export async function login(credentials: Credentials): Promise<User> {
  const data = await postJson<{ user: User }>('/api/session', credentials)
  return data.user
}
