import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react'
import { FormDialog } from '../components/FormDialog'
import { Field } from '../components/Field'
import { Header } from '../components/Header'
import { PermissionChips } from '../components/PermissionChips'
import {
  projectStatuses,
  getProject,
  getProjectMembers,
  inviteProject,
  updateProject,
  type Project,
  type ProjectInvitation,
  type ProjectMember,
  type ProjectPermissions,
} from '../features/projects/api'
import { ApiError } from '../lib/http'
import type { Permissions } from '../features/session/api'
import type { User } from '../lib/user'

type ProjectDetailPageProps = {
  projectId: string
  user: User
  permissions: Permissions
  onLogout: () => Promise<void>
  onBack: () => void
  invitationLinks: RefObject<Map<string, ProjectInvitation>>
}

type Tab = 'overview' | 'members'

const EMPTY_INVITE_PERMISSIONS: ProjectPermissions = {
  view: true,
  update: false,
  add: false,
  delete: false,
}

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
  onLogout,
  onBack,
  invitationLinks,
}: ProjectDetailPageProps) {
  const [project, setProject] = useState<Project | null>(null)
  const [members, setMembers] = useState<ProjectMember[] | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [tab, setTab] = useState<Tab>('members')

  const editDialog = useRef<HTMLDialogElement>(null)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editStatus, setEditStatus] = useState('active')
  const [editError, setEditError] = useState('')
  const [editSuccess, setEditSuccess] = useState('')
  const [saving, setSaving] = useState(false)

  const inviteDialog = useRef<HTMLDialogElement>(null)
  const inviteLink = useRef<HTMLInputElement>(null)
  const [inviteEmail, setInviteEmail] = useState('')
  const [invitePermissions, setInvitePermissions] = useState<ProjectPermissions>(EMPTY_INVITE_PERMISSIONS)
  const [inviteError, setInviteError] = useState('')
  const [renewing, setRenewing] = useState(false)
  const [copiedRow, setCopiedRow] = useState('')
  const [inviting, setInviting] = useState(false)
  const [inviteResult, setInviteResult] = useState<ProjectInvitation | null>(null)
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([getProject(projectId), getProjectMembers(projectId)]).then(
      ([projectData, memberData]) => {
        if (!active) return
        setProject(projectData)
        setMembers(memberData)
        setErrorMessage('')
      },
      (error) => {
        if (!active) return
        setProject(null)
        setMembers(null)
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Cannot load project. Try again later.',
        )
      },
    )
    return () => {
      active = false
    }
  }, [projectId, refreshKey])

  useEffect(() => {
    if (inviteResult) inviteLink.current?.focus()
  }, [inviteResult])

  const currentMember =
    members?.find((member) => member.user_id && member.email.toLowerCase() === user.email.toLowerCase()) ?? null
  const isSuperAdmin = permissions.can_invite_project_admins
  const canInvite = isSuperAdmin || currentMember?.role === 'project_admin'
  const inviteRole = isSuperAdmin ? 'project_admin' : 'member'
  const showPermissionToggles = !isSuperAdmin
  const permissionsToSend: ProjectPermissions = showPermissionToggles
    ? invitePermissions
    : { view: true, update: true, add: true, delete: true }

  function openEdit() {
    if (!project) return
    setEditName(project.name)
    setEditDescription(project.description ?? '')
    setEditStatus(project.status)
    setEditError('')
    setEditSuccess('')
    setTab('overview')
    editDialog.current?.showModal()
    editDialog.current?.querySelector('input')?.focus()
  }

  function openInvite(member?: ProjectMember) {
    setRenewing(Boolean(member))
    setInviteEmail(member?.email ?? '')
    setInvitePermissions(member?.permissions ?? EMPTY_INVITE_PERMISSIONS)
    setInviteError('')
    setInviteResult(null)
    setCopied(false)
    setCopyError('')
    inviteDialog.current?.showModal()
    inviteDialog.current?.querySelector('input')?.focus()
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

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!project || inviting || inviteResult) return
    const email = inviteEmail.trim()
    if (email.length === 0) {
      setInviteError('Enter an email address.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setInviteError('Enter a valid email address.')
      return
    }

    setInviting(true)
    setInviteError('')
    try {
      const invitation = await inviteProject(project.id, {
        email,
        role: inviteRole,
        permissions: permissionsToSend,
      })
      invitationLinks.current.set(invitation.id, invitation)
      setMembers(previous => [
        ...(previous ?? []).filter(member => member.id !== invitation.id),
        {
          id: invitation.id,
          user_id: null,
          status: 'invited',
          invitation_expires_at: invitation.expires_at,
          name: '',
          email: invitation.email,
          role: invitation.role,
          permissions: invitation.permissions,
          created_at: invitation.created_at,
          updated_at: invitation.created_at,
        },
      ])
      setInviteResult(invitation)
      setInviteEmail('')
      setCopied(false)
      setCopyError('')
    } catch (error) {
      setInviteError(
        error instanceof ApiError ? error.message : 'Cannot create invitation. Try again later.',
      )
    } finally {
      setInviting(false)
    }
  }

  async function copyInvitation() {
    if (!inviteResult) return
    try {
      await navigator.clipboard.writeText(inviteResult.link)
      setCopied(true)
      setCopyError('')
    } catch {
      setCopyError('Select and copy the link from the field.')
    }
  }

  async function copyFromRow(invitation: ProjectInvitation) {
    try {
      await navigator.clipboard.writeText(invitation.link)
      setCopiedRow(invitation.id)
    } catch {
      setCopied(false)
      setCopyError('Copy the link manually from the box below.')
      setInviteResult(invitation)
      inviteDialog.current?.showModal()
    }
  }

  const invitationTitle = renewing ? 'Renew invitation' : isSuperAdmin ? 'Invite admin' : 'Invite person'
  const invitationSubmitLabel = renewing ? 'Renew link' : 'Create invitation'

  const loading = project === null && members === null && !errorMessage
  const subtitle = project
    ? `${project.slug} · ${project.status}`
    : errorMessage
      ? 'Could not load project'
      : 'Loading project...'

  return (
    <main className="app-shell">
      <Header
        user={user}
        onLogout={onLogout}
        title={project?.name ?? 'Project'}
        subtitle={subtitle}
      >
        {project !== null && members !== null && !errorMessage && permissions.can_update_projects && (
          <button type="button" className="button-secondary" aria-haspopup="dialog" onClick={openEdit}>
            Edit project
          </button>
        )}
        <button type="button" className="button-secondary" onClick={onBack}>
          Back to projects
        </button>
      </Header>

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

      {project !== null && members !== null && !errorMessage && (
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

          {canInvite && (
            <FormDialog dialog={inviteDialog} title={inviteResult ? 'Invitation link' : invitationTitle}
              busy={inviting} submitLabel={inviteResult ? undefined : inviting ? 'Saving…' : invitationSubmitLabel}
              onSubmit={handleInvite} onClose={() => setInviteResult(null)}>
              {inviteResult ? (
                <div className="invite-result">
                  <div className="invite-result-heading">
                    <h3>Invitation link</h3>
                    <button type="button" className="link-button" onClick={copyInvitation}>
                      {copied ? 'Copied' : 'Copy link'}
                    </button>
                  </div>
                  <p>
                    Share this single-use link or code. It expires{' '}
                    {formatDate(inviteResult.expires_at)}.
                  </p>
                  <input
                    ref={inviteLink}
                    className="invite-code"
                    aria-label="Invitation link"
                    value={inviteResult.link}
                    readOnly
                    onFocus={(event) => event.currentTarget.select()}
                  />
                  <p className="code-line">
                    Code: <code>{inviteResult.code}</code>
                  </p>
                  {copyError && <p className="field-error">{copyError}</p>}
                </div>
              ) : (
                <>
                  <Field
                    label="Email"
                    type="email"
                    value={inviteEmail}
                    error={inviteError}
                    disabled={inviting || renewing}
                    autoComplete="email"
                    onChange={(value) => {
                      setInviteEmail(value)
                      setInviteError('')
                    }}
                  />
                  <div className="field">
                    <label htmlFor="invite-role">Role</label>
                    <select id="invite-role" value={inviteRole} disabled>
                      <option value={inviteRole}>
                        {inviteRole === 'project_admin' ? 'Project admin' : 'Member'}
                      </option>
                    </select>
                  </div>

                  {renewing && <p className="panel-hint">Renewing replaces the previous link.</p>}
                  {showPermissionToggles && (
                    <fieldset className="permission-picker" disabled={inviting}>
                      <legend>Permissions</legend>
                      <label className="check-row">
                        <input type="checkbox" checked={invitePermissions.view} disabled />
                        View (always on)
                      </label>
                      <label className="check-row">
                        <input
                          type="checkbox"
                          checked={invitePermissions.update}
                          onChange={(event) =>
                            setInvitePermissions((permissions) => ({
                              ...permissions,
                              update: event.target.checked,
                            }))
                          }
                        />
                        Update
                      </label>
                      <label className="check-row">
                        <input
                          type="checkbox"
                          checked={invitePermissions.add}
                          onChange={(event) =>
                            setInvitePermissions((permissions) => ({
                              ...permissions,
                              add: event.target.checked,
                            }))
                          }
                        />
                        Add
                      </label>
                      <label className="check-row">
                        <input
                          type="checkbox"
                          checked={invitePermissions.delete}
                          onChange={(event) =>
                            setInvitePermissions((permissions) => ({
                              ...permissions,
                              delete: event.target.checked,
                            }))
                          }
                        />
                        Delete
                      </label>
                    </fieldset>
                  )}

                  {!showPermissionToggles && (
                    <p className="panel-hint">
                      Project admins receive all four permissions.
                    </p>
                  )}
                </>
              )}
            </FormDialog>
          )}

          {editSuccess && <p className="success-message" role="status">{editSuccess}</p>}
          <div className="tabs" role="tablist" aria-label="Project sections">
            <button
              type="button"
              role="tab"
              id="tab-overview"
              aria-selected={tab === 'overview'}
              aria-controls="panel-overview"
              className={tab === 'overview' ? 'tab active' : 'tab'}
              onClick={() => setTab('overview')}
            >
              Overview
            </button>
            <button
              type="button"
              role="tab"
              id="tab-members"
              aria-selected={tab === 'members'}
              aria-controls="panel-members"
              className={tab === 'members' ? 'tab active' : 'tab'}
              onClick={() => setTab('members')}
            >
              Members
            </button>
          </div>

          {tab === 'overview' ? (
            <div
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
                  <dd>{project.status}</dd>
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
          ) : (
            <div
              id="panel-members"
              role="tabpanel"
              aria-labelledby="tab-members"
              tabIndex={0}
            >
              <div className="members-toolbar">
                {isSuperAdmin && (
                  <span className="panel-hint">You can invite project admins.</span>
                )}
                {!isSuperAdmin && currentMember?.role === 'project_admin' && (
                  <span className="panel-hint">
                    You can invite members with chosen permissions.
                  </span>
                )}
                {canInvite && (
                  <button
                    type="button"
                    className="button-secondary"
                    aria-haspopup="dialog"
                    onClick={() => openInvite()}
                  >
                    {isSuperAdmin ? 'Invite admin' : 'Invite person'}
                  </button>
                )}
              </div>

              <div className="table-wrap">
                <table className="member-table">
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Email</th>
                      <th scope="col">Permissions</th>
                      <th scope="col">Role</th>
                      <th scope="col">Status</th>
                      {canInvite && <th scope="col">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((member) => {
                      const isInvited = member.status === 'invited'
                      const savedLink = invitationLinks.current.get(member.id)
                      const link = savedLink?.expires_at === member.invitation_expires_at ? savedLink : undefined
                      const canManageInvitation = isInvited && canInvite && member.role === inviteRole
                      const isCurrentUser = !isInvited &&
                        member.email.toLowerCase() === user.email.toLowerCase()
                      return (
                        <tr key={member.id}>
                          <td>
                            <span className="member-name">{member.name || '—'}</span>
                            {isCurrentUser && <span className="you-badge">You</span>}
                          </td>
                          <td>{member.email}</td>
                          <td>
                            <PermissionChips permissions={member.permissions} />
                          </td>
                          <td>
                            <span className={`status-text ${member.role}`}>
                              {roleLabel(member.role)}
                            </span>
                          </td>
                          <td>
                            <span className={`status-pill ${isInvited ? 'invited' : 'active'}`}>
                              {isInvited ? 'Invited' : 'Joined'}
                            </span>
                          </td>
                          {canInvite && (
                            <td>
                              {canManageInvitation && (link ? (
                                <button type="button" className="link-button"
                                  onClick={() => void copyFromRow(link)}>
                                  {copiedRow === member.id ? 'Copied' : 'Copy link'}
                                </button>
                              ) : (
                                <button type="button" className="link-button" aria-haspopup="dialog"
                                  onClick={() => openInvite(member)}>Renew link</button>
                              ))}
                            </td>
                          )}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </main>
  )
}