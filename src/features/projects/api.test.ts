import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createProject,
  getProject,
  getProjectMembers,
  getProjects,
  inviteProject,
  updateProject,
} from './api'

const projectA = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Alpha',
  slug: 'alpha',
  status: 'active',
  created_at: '2026-12-26T00:00:00Z',
  updated_at: '2026-12-26T00:00:00Z',
  member_count: 1,
}

const projectB = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Beta',
  slug: 'beta',
  status: 'inactive',
  created_at: '2026-12-26T01:00:00Z',
  updated_at: '2026-12-26T01:00:00Z',
  member_count: 2,
}

const memberGrace = {
  id: '33333333-3333-4333-8333-333333333333',
  user_id: '44444444-4444-4444-8444-444444444444',
  email: 'grace@example.com',
  name: 'Grace Hopper',
  role: 'project_admin',
  permissions: { view: true, update: true, add: true, delete: true },
  created_at: '2026-12-26T00:00:00Z',
  updated_at: '2026-12-26T00:00:00Z',
}

const memberOther = {
  ...memberGrace,
  id: '55555555-5555-4555-8555-555555555555',
  user_id: '66666666-6666-4666-8666-666666666666',
  email: 'other@example.com',
  name: 'Other User',
  role: 'member',
  permissions: { view: true, update: false, add: false, delete: false },
}

function response(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status })
}

const requests: Array<{ url: string; init?: RequestInit }> = []

function stubFetch(handler: (url: string, init?: RequestInit) => Response): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      requests.push({ url, init })
      return handler(url, init)
    }),
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  requests.length = 0
})

describe('project api', () => {
  it('shares concurrent reads but requests a fresh list after settlement', async () => {
    stubFetch(() => response(200, [projectA]))
    await Promise.all([getProjects(), getProjects()])
    expect(requests).toHaveLength(1)
    await getProjects()
    expect(requests).toHaveLength(2)
  })

  it('retries failed reads and invalidates pending reads across writes', async () => {
    stubFetch(() => response(500, {}))
    await expect(getProjects()).rejects.toThrow()
    stubFetch(() => response(200, [projectA]))
    await Promise.all([getProjects(), createProject('Beta'), getProjects()])
    expect(requests).toHaveLength(4)
  })

  it('creates a draft with its description', async () => {
    const draft = { ...projectA, description: 'Example', status: 'draft' }
    stubFetch(() => response(201, draft))
    await expect(createProject('Alpha', { description: 'Example', status: 'draft' })).resolves.toEqual(draft)
    expect(JSON.parse(String(requests[0].init?.body))).toEqual({
      name: 'Alpha', description: 'Example', status: 'draft',
    })
  })

  it('returns the project list', async () => {
    stubFetch(() => response(200, [projectA, projectB]))

    await expect(getProjects()).resolves.toEqual([projectA, projectB])
  })

  it('returns the members of a project', async () => {
    stubFetch(() => response(200, { project_id: projectA.id, members: [memberGrace, memberOther] }))

    await expect(getProjectMembers(projectA.id)).resolves.toEqual([memberGrace, memberOther])
  })

  it('fetches a single project by id', async () => {
    stubFetch((url) => {
      if (url === `/api/projects/${projectB.id}`) return response(200, projectB)
      return response(404, { error: 'not_found', message: 'Project not found.' })
    })

    await expect(getProject(projectB.id)).resolves.toEqual(projectB)
  })

  it('throws a not-found error when the project is missing', async () => {
    stubFetch(() => response(404, { error: 'not_found', message: 'Project not found.' }))

    await expect(getProject(projectB.id)).rejects.toMatchObject({
      message: 'Project not found.',
      status: 404,
    })
  })

  it('creates a project through POST /api/projects', async () => {
    const draft = {
      id: projectB.id,
      name: 'Gamma',
      slug: 'gamma',
      status: 'active',
      created_at: '2026-12-26T02:00:00Z',
      updated_at: '2026-12-26T02:00:00Z',
    }
    stubFetch((url) => {
      expect(url).toBe('/api/projects')
      return response(201, draft)
    })

    await expect(createProject('Gamma')).resolves.toEqual(draft)
    expect(requests).toHaveLength(1)
    expect(requests[0].init?.method).toBe('POST')
    expect(JSON.parse(requests[0].init?.body as string)).toEqual({ name: 'Gamma' })
  })

  it('updates a project through PATCH /api/projects/{id}', async () => {
    const draft = { ...projectB, name: 'Beta Updated', status: 'inactive' }
    const input = { name: 'Beta Updated', status: 'inactive' }
    stubFetch((url) => {
      expect(url).toBe(`/api/projects/${projectB.id}`)
      return response(200, draft)
    })

    await expect(updateProject(projectB.id, input)).resolves.toEqual(draft)
    expect(requests[0].init?.method).toBe('PATCH')
    expect(JSON.parse(requests[0].init?.body as string)).toEqual(input)
  })

  it('invites a member through POST /api/projects/{projectID}/invitations', async () => {
    const input = {
      email: 'new@example.com',
      role: 'member',
      permissions: { view: true, update: true, add: false, delete: false },
    }
    const invitation = {
      id: '77777777-7777-4777-8777-777777777777',
      project_id: projectB.id,
      email: input.email,
      role: input.role,
      permissions: input.permissions,
      code: 'code',
      link: 'http://localhost:5173/join?code=code',
      expires_at: '2026-12-30T00:00:00Z',
      created_at: '2026-12-26T00:00:00Z',
    }
    stubFetch((url) => {
      expect(url).toBe(`/api/projects/${projectB.id}/invitations`)
      return response(201, invitation)
    })

    await expect(inviteProject(projectB.id, input)).resolves.toEqual(invitation)
    expect(requests[0].init?.method).toBe('POST')
    expect(JSON.parse(requests[0].init?.body as string)).toEqual(input)
  })
})