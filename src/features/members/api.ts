import { getJson } from '../../lib/http'
import type { Paginated } from '../pagination/useServerPage'

export type WorkspaceMember = {
  id: string
  name: string
  email: string
  role: string
  status: string
}

export type WorkspaceMemberListParams = {
  limit?: number
  offset?: number
  q?: string
  status?: string
  sort?: string
}

export type WorkspaceMembersPage = Paginated<WorkspaceMember> & {
  super_admin: WorkspaceMember | null
  overall_total: number
  pending_count: number
}

export async function getWorkspaceMembers(params: WorkspaceMemberListParams = {}): Promise<WorkspaceMembersPage> {
  const search = new URLSearchParams()
  if (params.limit !== undefined) search.set('limit', String(params.limit))
  if (params.offset !== undefined) search.set('offset', String(params.offset))
  if (params.q) search.set('q', params.q)
  if (params.status) search.set('status', params.status)
  if (params.sort) search.set('sort', params.sort)
  const query = search.toString()
  return getJson<WorkspaceMembersPage>(`/api/members${query ? `?${query}` : ''}`)
}
