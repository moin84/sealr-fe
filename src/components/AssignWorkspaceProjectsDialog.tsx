import { useRef, useState, type FormEvent } from 'react'
import { FormDialog } from './FormDialog'
import { assignProjectMember, getProjects, getProjectMembers, type Project, type ProjectMember, type ProjectRole } from '../features/projects/api'
import { ApiError } from '../lib/http'
import { initials } from '../lib/initials'

const maxPages = 20

async function fetchAllProjects(): Promise<Project[]> {
  const result: Project[] = []
  let offset = 0
  let hasMore = true
  while (hasMore && result.length < maxPages * 100) {
    const page = await getProjects({ limit: 100, offset })
    result.push(...page.items)
    hasMore = page.has_more
    offset += page.limit
  }
  return result
}

async function fetchAllProjectMembers(projectId: string): Promise<ProjectMember[]> {
  const result: ProjectMember[] = []
  let offset = 0
  let hasMore = true
  while (hasMore && result.length < maxPages * 100) {
    const page = await getProjectMembers(projectId, { limit: 100, offset })
    result.push(...page.items)
    hasMore = page.has_more
    offset += page.limit
  }
  return result
}

const permissionOptions = [
  { key: 'update', label: 'Update' },
  { key: 'add', label: 'Add' },
  { key: 'delete', label: 'Delete' },
] as const

type Props = {
  members: Array<{ id: string; email: string; name: string; status?: string }>
  onAssigned: () => void
}

export function AssignWorkspaceProjectsDialog({ members, onAssigned }: Props) {
  const pendingCount = members.filter(member => member.status === 'pending').length
  const dialog = useRef<HTMLDialogElement>(null)
  const [projects, setProjects] = useState<Project[] | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const [role, setRole] = useState<ProjectRole>('member')
  const [permissions, setPermissions] = useState({ update: false, add: false, delete: false })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [loadingError, setLoadingError] = useState('')

  function open() {
    setSelected([])
    setRole('member')
    setPermissions({ update: false, add: false, delete: false })
    setError('')
    setLoadingError('')
    setProjects(null)
    dialog.current?.showModal()
    fetchAllProjects().then(
      setProjects,
      failure => setLoadingError(failure instanceof ApiError ? failure.message : 'Could not load projects.'),
    )
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !selected.length) return
    setBusy(true)
    setError('')
    try {
      const currentMembers = await Promise.all(selected.map(fetchAllProjectMembers))
      const assignments = selected.flatMap((projectId, index) => {
        const assignedEmails = new Set(currentMembers[index].map(member => member.email.toLowerCase()))
        return members
          .filter(member => !assignedEmails.has(member.email.toLowerCase()))
          .map(member => assignProjectMember(projectId, {
            email: member.email,
            role,
            permissions: { view: true, update: role === 'project_admin' || permissions.update,
              add: role === 'project_admin' || permissions.add, delete: role === 'project_admin' || permissions.delete },
          }))
      })
      if (assignments.length === 0) {
        setError('All selected members are already members of the selected projects.')
        return
      }
      const results = await Promise.allSettled(assignments)
      const failed = results.filter(result => result.status === 'rejected').length
      if (failed > 0) {
        setError(`Assigned ${results.length - failed} of ${results.length} new project assignments. ${failed} could not be completed.`)
        return
      }
      dialog.current?.close()
      onAssigned()
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : 'Cannot load current project assignments.')
    } finally {
      setBusy(false)
    }
  }

  function toggleProject(projectId: string) {
    setSelected(current => current.includes(projectId)
      ? current.filter(id => id !== projectId)
      : [...current, projectId])
  }

  return (
    <>
      <button type="button" className="button-secondary" aria-haspopup="dialog"
        disabled={!members.length}
        title={members.length === 0 ? 'Select one or more members to assign projects.' : undefined}
        onClick={open}>
        Assign projects{members.length > 1 ? ` to ${members.length} members` : ''}
      </button>
      <FormDialog dialog={dialog} title="Assign projects" busy={busy}
        submitLabel={busy ? 'Assigning…'
          : `Assign ${selected.length} project${selected.length === 1 ? '' : 's'} to ${members.length} member${members.length === 1 ? '' : 's'}`}
        submitDisabled={!selected.length || projects === null || Boolean(loadingError)}
        onSubmit={submit} onClose={() => { setSelected([]); setError('') }}>
        <p className="panel-hint">Selected members</p>
        <ul className="selected-member-list">
          {members.map(member => (
            <li key={member.id}>
              <span className="workspace-avatar member-avatar" aria-hidden="true">{initials(member.name || member.email)}</span>
              <span className="selected-member-name">
                {member.name || member.email}
                <small>{member.name ? member.email : ''}</small>
              </span>
            </li>
          ))}
        </ul>
        {pendingCount > 0 && <p className="panel-hint">{pendingCount} pending member{pendingCount === 1 ? '' : 's'} will gain access when they sign up.</p>}
        {loadingError ? <p className="form-error" role="alert">{loadingError}</p> : projects === null ? (
          <p className="loading" role="status">Loading projects…</p>
        ) : projects.length === 0 ? (
          <p className="panel-hint">Create a project before assigning members.</p>
        ) : (
          <fieldset className="project-choice-list" disabled={busy}>
            <legend>Projects</legend>
            {projects.map(project => (
              <label className="project-choice" key={project.id}>
                <input type="checkbox" checked={selected.includes(project.id)} onChange={() => toggleProject(project.id)} />
                <span><strong>{project.name}</strong><small>{project.slug}</small></span>
                <span className={`status-pill ${project.status}`}>{project.status}</span>
              </label>
            ))}
          </fieldset>
        )}
        {projects !== null && projects.length > 0 && selected.length === 0 && (
          <p className="panel-hint">Select one or more projects to assign.</p>
        )}
        <label className="field">Project role
          <select value={role} disabled={busy} onChange={event => setRole(event.target.value as ProjectRole)}>
            <option value="member">Member</option>
            <option value="project_admin">Project admin</option>
          </select>
        </label>
        {role === 'member' && (
          <fieldset className="permission-picker" disabled={busy}>
            <legend>Permissions</legend>
            <label className="check-row"><input type="checkbox" checked disabled /> View</label>
            {permissionOptions.map(permission => (
              <label className="check-row" key={permission.key}>
                <input type="checkbox" checked={permissions[permission.key]}
                  onChange={event => setPermissions(current => ({ ...current, [permission.key]: event.target.checked }))} />
                {permission.label}
              </label>
            ))}
          </fieldset>
        )}
        {role === 'project_admin' && <p className="panel-hint">Project admins receive all project permissions.</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </FormDialog>
    </>
  )
}
