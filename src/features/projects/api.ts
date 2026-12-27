import { getJson, patchJson, postJson } from '../../lib/http'

export type Project = {
  id: string
  name: string
  description: string
  slug: string
  status: string
  created_at: string
  updated_at: string
  member_count: number
}

export type ProjectPermissions = {
  view: boolean
  update: boolean
  add: boolean
  delete: boolean
}

export type ProjectMember = {
  status: 'joined' | 'invited'
  invitation_expires_at?: string
  id: string
  user_id: string | null
  email: string
  name: string
  role: string
  permissions: ProjectPermissions
  created_at: string
  updated_at: string
}

type ProjectMembersResponse = {
  project_id: string
  members: ProjectMember[]
}

export type ProjectDraft = {
  id: string
  name: string
  description: string
  slug: string
  status: string
  created_at: string
  updated_at: string
}

export type InviteProjectInput = {
  email: string
  role: string
  permissions: ProjectPermissions
}

export type ProjectInvitation = {
  id: string
  project_id: string
  email: string
  role: string
  permissions: ProjectPermissions
  code: string
  link: string
  expires_at: string
  created_at: string
}

export async function getProjects(): Promise<Project[]> {
  return getJson<Project[]>('/api/projects')
}

export const projectStatuses = ['active', 'draft', 'archived', 'inactive'] as const

type ProjectFields = { name: string; description?: string; status?: string }

export async function createProject(name: string, options: Omit<ProjectFields, 'name'> = {}): Promise<ProjectDraft> {
  return postJson<ProjectDraft>('/api/projects', { name, ...options })
}

export async function updateProject(
  projectId: string,
  input: Partial<ProjectFields>,
): Promise<ProjectDraft> {
  return patchJson<ProjectDraft>(`/api/projects/${projectId}`, input)
}

export async function inviteProject(
  projectId: string,
  input: InviteProjectInput,
): Promise<ProjectInvitation> {
  return postJson<ProjectInvitation>(`/api/projects/${projectId}/invitations`, input)
}

export async function getProject(projectId: string): Promise<Project> {
  return getJson<Project>(`/api/projects/${projectId}`)
}

export async function getProjectMembers(projectId: string): Promise<ProjectMember[]> {
  const data = await getJson<ProjectMembersResponse>(`/api/projects/${projectId}/members`)
  return data.members
}