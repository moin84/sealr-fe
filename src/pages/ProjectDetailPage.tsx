import { ListSelect, SearchField } from '../components/ListFilters'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { InviteMemberDialog } from '../components/InviteMemberDialog'
import { Pagination } from '../components/Pagination'
import { FormDialog } from '../components/FormDialog'
import { Field } from '../components/Field'
import { PageHeading } from '../components/PageHeading'
import { SortColumn, type SortDirection } from '../components/SortColumn'
import { useServerPage } from '../features/pagination/useServerPage'
import { PermissionChips } from '../components/PermissionChips'
import {
  projectStatuses,
  getProject,
  getProjectMembers,
  updateProject,
  type Project,
  type ProjectMember,
} from '../features/projects/api'
import { ProjectSecretsPanel } from '../features/secrets/ProjectSecretsPanel'
import { ApiError } from '../lib/http'
import type { Permissions } from '../features/session/api'
import type { User } from '../lib/user'

type ProjectDetailPageProps = {
  projectId: string
  user: User
  permissions: Permissions
  onBack: () => void
}

const projectTabs = ['overview', 'members', 'secrets'] as const
type Tab = typeof projectTabs[number]

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString()
}

function roleLabel(role: string): string {
  return role === 'project_admin' ? 'Project admin' : 'Member'
}

export function ProjectDetailPage({
  projectId,
  user,
  permissions,
  onBack,
}: ProjectDetailPageProps) {
  const [project, setProject] = useState<Project | null>(null)
  const [members, setMembers] = useState<ProjectMember[] | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [tab, setTab] = useState<Tab>('members')
  const [memberSort, setMemberSort] = useState<SortDirection>()
  const [memberQuery, setMemberQuery] = useState('')
  const [memberRole, setMemberRole] = useState('')
  const [memberStatus, setMemberStatus] = useState('')
  const [memberItems, setMemberItems] = useState<ProjectMember[] | null>(null)
  const [memberTotal, setMemberTotal] = useState(0)
  const [membersError, setMembersError] = useState('')

  const editDialog = useRef<HTMLDialogElement>(null)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editStatus, setEditStatus] = useState('active')
  const [editError, setEditError] = useState('')
  const [editSuccess, setEditSuccess] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    getProject(projectId).then(
      async (projectData) => {
        if (!active) return
        setProject(projectData)
        setErrorMessage('')
        try {
          const result: ProjectMember[] = []
          let offset = 0
          let hasMore = true
          while (hasMore && result.length < 2000) {
            const page = await getProjectMembers(projectId, { limit: 100, offset })
            if (!active) return
            result.push(...page.items)
            hasMore = page.has_more
            offset += page.limit
          }
          if (active) setMembers(result)
        } catch {
          if (active) setMembers([])
        }
      },
      (error) => {
        if (!active) return
        setProject(null)
        setMembers([])
        setErrorMessage(error instanceof ApiError ? error.message : 'Cannot load project. Try again later.')
      },
    )
    return () => {
      active = false
    }
  }, [projectId, refreshKey])

  function openEdit() {
    if (!project) return
    setEditName(project.name)
    setEditDescription(project.description ?? '')
    setEditStatus(project.status)
    setEditError('')
    setEditSuccess('')
    editDialog.current?.showModal()
    editDialog.current?.querySelector('input')?.focus()
  }

  async function handleSaveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!project || saving) return
    const trimmed = editName.trim()
    if (trimmed.length === 0) {
      setEditError('Enter a project name.')
      return
    }
    if (trimmed.length > 100) {
      setEditError('Project name must be at most 100 characters.')
      return
    }

    setSaving(true)
    setEditError('')
    setEditSuccess('')
    try {
      await updateProject(project.id, { name: trimmed, status: editStatus, description: editDescription.trim() })
      editDialog.current?.close()
      setEditSuccess('Project updated.')
      setRefreshKey((key) => key + 1)
    } catch (error) {
      setEditError(
        error instanceof ApiError ? error.message : 'Cannot update project. Try again later.',
      )
    } finally {
      setSaving(false)
    }
  }

  const memberApiSort = memberSort === 'ascending' ? 'name-asc' : memberSort === 'descending' ? 'name-desc' : ''
  const filterKey = `${memberQuery}\u0000${memberRole}\u0000${memberStatus}\u0000${memberApiSort}\u0000${refreshKey}`
  const { page: memberPage, pageCount: memberPageCount, offset: memberOffset, setPage: setMemberPage } = useServerPage(memberTotal, 20, filterKey)

  useEffect(() => {
    let active = true
    getProjectMembers(projectId, {
      limit: 20,
      offset: memberOffset,
      q: memberQuery,
      role: memberRole,
      status: memberStatus,
      sort: memberApiSort,
    }).then(
      (result) => {
        if (!active) return
        setMemberItems(result.items)
        setMemberTotal(result.total)
        setMembersError('')
      },
      (error) => {
        if (!active) return
        setMembersError(error instanceof ApiError ? error.message : 'Cannot load members. Try again later.')
      },
    )
    return () => {
      active = false
    }
  }, [projectId, memberPage, memberOffset, memberQuery, memberRole, memberStatus, memberApiSort, refreshKey])

  const hasMemberFilters = memberQuery.trim() !== '' || memberRole !== '' || memberStatus !== ''

  const canManageEnvironments = !permissions.can_manage_members && (members?.some(member =>
    member.status === 'joined' && member.role === 'project_admin' && member.email.toLowerCase() === user.email.toLowerCase()
  ) ?? false)
  const visibleTabs: readonly Tab[] = permissions.can_manage_members
    ? ['overview', 'members']
    : projectTabs
  const selectedTab = tab === 'secrets' && permissions.can_manage_members ? 'members' : tab
  const tabIndex = visibleTabs.indexOf(selectedTab)

  const loading = project === null && !errorMessage
  const subtitle = project
    ? `${project.slug} · ${project.status}`
    : errorMessage
      ? 'Could not load project'
      : 'Loading project...'

  return (
    <div className="workspace-view">
      <PageHeading title={project?.name ?? 'Project'} subtitle={subtitle}>
        {project !== null && !errorMessage && permissions.can_update_projects && (
          <button type="button" className="primary" aria-haspopup="dialog" onClick={openEdit}>
            Edit project
          </button>
        )}
        <button type="button" className="button-secondary" onClick={onBack}>
          Back to projects
        </button>
      </PageHeading>

      {loading && <p className="loading" role="status">Loading project...</p>}

      {!loading && errorMessage && (
        <div className="form-error" role="alert">
          <p>{errorMessage}</p>
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setProject(null)
              setMembers(null)
              setErrorMessage('')
              setRefreshKey((key) => key + 1)
            }}
          >
            Retry
          </button>
          <button type="button" className="link-button" onClick={onBack}>
            Back to projects
          </button>
        </div>
      )}

      {project !== null && !errorMessage && (
        <>
          {permissions.can_update_projects && (
            <FormDialog dialog={editDialog} title="Edit project" busy={saving}
              submitLabel={saving ? 'Saving…' : 'Save changes'} onSubmit={handleSaveProject}>
              <Field label="Project name" value={editName} error={editError} maxLength={100}
                disabled={saving} onChange={value => {
                  setEditName(value)
                  setEditError('')
                }} />
              <Field label="Description (optional)" value={editDescription} maxLength={500}
                disabled={saving} onChange={setEditDescription} />
              <label className="field">
                Status
                <select value={editStatus} disabled={saving}
                  onChange={event => setEditStatus(event.target.value)}>
                  {projectStatuses.map(value => (
                    <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>
                  ))}
                </select>
              </label>
            </FormDialog>
          )}

          {editSuccess && <p className="success-message" role="status">{editSuccess}</p>}
          <div className="tabs" role="tablist" aria-label="Project sections"
            onKeyDown={event => {
              const nextIndex = {
                ArrowLeft: (tabIndex + visibleTabs.length - 1) % visibleTabs.length,
                ArrowRight: (tabIndex + 1) % visibleTabs.length,
                Home: 0,
                End: visibleTabs.length - 1,
              }[event.key]
              if (nextIndex === undefined) return
              event.preventDefault()
              setTab(visibleTabs[nextIndex])
              event.currentTarget.querySelectorAll('button')[nextIndex]?.focus()
            }}>
            {visibleTabs.map(section => (
              <button key={section} type="button" role="tab" id={`tab-${section}`}
                aria-selected={selectedTab === section} aria-controls={`panel-${section}`}
                tabIndex={selectedTab === section ? 0 : -1}
                className={selectedTab === section ? 'tab active' : 'tab'} onClick={() => setTab(section)}>
                {section[0].toUpperCase() + section.slice(1)}
              </button>
            ))}
          </div>

          <div
            hidden={selectedTab !== 'overview'}
            id="panel-overview"
            role="tabpanel"
            aria-labelledby="tab-overview"
            tabIndex={0}
          >
            <dl className="project-details">
              <div>
                <dt>Name</dt>
                <dd>{project.name}</dd>
              </div>
              <div>
                <dt>Description</dt>
                <dd>{project.description || '—'}</dd>
              </div>
              <div>
                <dt>Slug</dt>
                <dd>{project.slug}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd><span className={`status-pill ${project.status}`}>{project.status}</span></dd>
              </div>
              <div>
                <dt>Members</dt>
                <dd>{project.member_count}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{formatDate(project.created_at)}</dd>
              </div>
              <div>
                <dt>Updated</dt>
                <dd>{formatDate(project.updated_at)}</dd>
              </div>
            </dl>
          </div>
          <div
            hidden={selectedTab !== 'members'}
            id="panel-members"
            role="tabpanel"
            aria-labelledby="tab-members"
            className="workspace-panel"
            tabIndex={0}
          >
            {permissions.can_manage_members && (
              <div className="members-actions">
                <InviteMemberDialog projectId={project.id} onAssigned={() => setRefreshKey(key => key + 1)} />
              </div>
            )}

            <div className="list-toolbar">
              <SearchField label="Search project members" placeholder="Search members…" value={memberQuery} onChange={setMemberQuery} />
              <ListSelect label="Filter by role" value={memberRole} onChange={setMemberRole}>
                <option value="">All roles</option>
                <option value="member">Member</option>
                <option value="project_admin">Project admin</option>
              </ListSelect>
              <ListSelect label="Filter by status" value={memberStatus} onChange={setMemberStatus}>
                <option value="">All statuses</option>
                <option value="joined">Joined</option>
                <option value="invited">Pending signup</option>
              </ListSelect>
            </div>

            {memberItems === null && !membersError && <p className="loading" role="status">Loading members…</p>}
            {membersError && (
              <div className="form-error" role="alert">
                <p>{membersError}</p>
                <button type="button" className="link-button" onClick={() => setRefreshKey(key => key + 1)}>Retry</button>
              </div>
            )}
            {memberItems !== null && (
              <>
                <div className="table-wrap" tabIndex={0} role="region" aria-label="Project members table">
                  <table className="member-table">
                    <thead>
                      <tr>
                        <SortColumn label="Name" direction={memberSort} onSort={setMemberSort} />
                        <th scope="col">Email</th>
                        {!permissions.can_manage_members && <th scope="col">Permissions</th>}
                        <th scope="col">Role</th>
                        <th scope="col">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {memberItems.map((member) => {
                        const isInvited = member.status === 'invited'
                        const isCurrentUser = !isInvited &&
                          member.email.toLowerCase() === user.email.toLowerCase()
                        return (
                          <tr key={member.id}>
                            <td>
                              <span className="member-name">{member.name || '—'}</span>
                              {isCurrentUser && <span className="you-badge">You</span>}
                            </td>
                            <td>{member.email}</td>
                            {!permissions.can_manage_members && (
                              <td><PermissionChips permissions={member.permissions} /></td>
                            )}
                            <td>
                              <span className={`status-text ${member.role}`}>
                                {roleLabel(member.role)}
                              </span>
                            </td>
                            <td>
                              <span className={`status-pill ${isInvited ? 'invited' : 'active'}`}>
                                {isInvited ? 'Pending signup' : 'Joined'}
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                  {memberTotal === 0 && (
                    <div className="no-results">
                      {hasMemberFilters ? (
                        <>No members match your filters.{' '}
                          <button className="link-button" onClick={() => {
                            setMemberQuery('')
                            setMemberRole('')
                            setMemberStatus('')
                          }}>
                            Clear filters
                          </button>
                        </>
                      ) : (
                        'No members yet.'
                      )}
                    </div>
                  )}
                </div>

                <Pagination page={memberPage} pageCount={memberPageCount} total={memberTotal}
                  start={memberTotal === 0 ? 0 : memberOffset + 1}
                  end={Math.min(memberOffset + 20, memberTotal)}
                  onChange={setMemberPage} label="Project members" />
              </>
            )}
          </div>
          {!permissions.can_manage_members && (
            <div id="panel-secrets" role="tabpanel" aria-labelledby="tab-secrets" tabIndex={0}
              hidden={selectedTab !== 'secrets'}>
              <ProjectSecretsPanel projectId={project.id} canManage={canManageEnvironments} members={members ?? []} />
            </div>
          )}
        </>
      )}
    </div>
  )
}