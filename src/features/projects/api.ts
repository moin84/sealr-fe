import { getJson, patchJson, postJson } from '../../lib/http'
import type { Paginated } from '../pagination/useServerPage'

export type ProjectListParams = {
  limit?: number
  offset?: number
  q?: string
  status?: string
  sort?: string
}

export type ProjectMemberListParams = {
  limit?: number
  offset?: number
  q?: string
  role?: string
  status?: string
  sort?: string
}

export type Project = {
  id: string
  name: string
  description: string
  slug: string
  status: string
  created_at: string
  updated_at: string
  member_count: number
  my_role?: ProjectRole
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

export type ProjectDraft = {
  id: string
  name: string
  description: string
  slug: string
  status: string
  created_at: string
  updated_at: string
}

export type ProjectRole = 'member' | 'project_admin'

export type AssignProjectMemberInput = {
  email: string
  role: ProjectRole
  permissions: ProjectPermissions
}

export async function getProjects(params: ProjectListParams = {}): Promise<Paginated<Project>> {
  const search = new URLSearchParams()
  if (params.limit !== undefined) search.set('limit', String(params.limit))
  if (params.offset !== undefined) search.set('offset', String(params.offset))
  if (params.q) search.set('q', params.q)
  if (params.status) search.set('status', params.status)
  if (params.sort) search.set('sort', params.sort)
  const query = search.toString()
  return getJson<Paginated<Project>>(`/api/projects${query ? `?${query}` : ''}`)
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

export function assignProjectMember(
  projectId: string,
  input: AssignProjectMemberInput,
): Promise<ProjectMember> {
  return postJson<ProjectMember>(`/api/projects/${projectId}/members`, input)
}

export async function getProject(projectId: string): Promise<Project> {
  return getJson<Project>(`/api/projects/${projectId}`)
}

export async function getProjectMembers(projectId: string, params: ProjectMemberListParams = {}): Promise<Paginated<ProjectMember>> {
  const search = new URLSearchParams()
  if (params.limit !== undefined) search.set('limit', String(params.limit))
  if (params.offset !== undefined) search.set('offset', String(params.offset))
  if (params.q) search.set('q', params.q)
  if (params.role) search.set('role', params.role)
  if (params.status) search.set('status', params.status)
  if (params.sort) search.set('sort', params.sort)
  const query = search.toString()
  return getJson<Paginated<ProjectMember>>(`/api/projects/${projectId}/members${query ? `?${query}` : ''}`)
}