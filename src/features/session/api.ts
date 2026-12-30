// Session calls: who is signed in, and logout.
// The session lives in an HttpOnly cookie that the browser sends for us.
import { getJson, postJson } from '../../lib/http'
import type { User } from '../../lib/user'

export type Permissions = {
  can_create_projects: boolean
  can_update_projects: boolean
  can_manage_members: boolean
}

export const emptyPermissions: Permissions = {
  can_create_projects: false,
  can_update_projects: false,
  can_manage_members: false,
}

export async function getPermissions(): Promise<Permissions> {
  return getJson<Permissions>('/api/me/permissions')
}

// Returns the signed-in user, or null when there is no valid session.
// A failed check (for example, the server is down) also gives null,
// so the app opens on the login page.
export async function getCurrentUser(): Promise<User | null> {
  try {
    const data = await getJson<{ user: User }>('/api/session/me')
    return data.user
  } catch {
    return null
  }
}

export async function logout(): Promise<void> {
  await postJson<{ status: string }>('/api/session/logout', {})
}

export function resetPassword(email: string, code: string, newPassword: string): Promise<void> {
  return postJson<void>('/api/password/reset', { email, code, new_password: newPassword })
}

export function updatePassword(currentPassword: string, newPassword: string): Promise<void> {
  return postJson<void>('/api/me/password', {
    current_password: currentPassword,
    new_password: newPassword,
  })
}
