import { postJson } from '../../lib/http'

export type WorkspaceInvitation = {
  code: string
  link: string
  email: string
  expires_at: string
}

export function createWorkspaceInvitation(email: string): Promise<WorkspaceInvitation> {
  return postJson<WorkspaceInvitation>('/api/invitations', { email })
}

export function lookupWorkspaceInvitation(code: string): Promise<{ email: string }> {
  return postJson<{ email: string }>('/api/invitations/lookup', { code })
}
