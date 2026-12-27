import { Menu } from '../components/Menu'
import { useEffect, useState } from 'react'
import { CreateProjectDialog } from '../components/CreateProjectDialog'
import { Header } from '../components/Header'
import { projectStatuses, getProjects, type Project } from '../features/projects/api'
import { ApiError } from '../lib/http'
import type { Permissions } from '../features/session/api'
import type { User } from '../lib/user'

const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

type ProjectListPageProps = {
  user: User
  permissions: Permissions
  onLogout: () => Promise<void>
  onOpenProject: (projectId: string) => void
}

export function ProjectListPage({
  user,
  permissions,
  onLogout,
  onOpenProject,
}: ProjectListPageProps) {
  const [projects, setProjects] = useState<Project[] | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [createSuccess, setCreateSuccess] = useState('')

  useEffect(() => {
    let active = true
    getProjects().then(
      (items) => {
        if (!active) return
        setProjects(items)
        setErrorMessage('')
      },
      (error) => {
        if (!active) return
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Cannot load projects. Try again later.',
        )
      },
    )
    return () => {
      active = false
    }
  }, [refreshKey])

  function handleCreated() {
    setQuery('')
    setStatus('')
    setCreateSuccess('Project created.')
    setRefreshKey(key => key + 1)
  }

  const search = query.trim().toLowerCase()
  const filtered = projects?.filter(project =>
    (!status || project.status === status) &&
    (project.name.toLowerCase().includes(search) || project.slug.toLowerCase().includes(search))
  ) ?? []

  const loading = projects === null && !errorMessage
  const canCreate = permissions.can_create_projects
  const subtitle = loading
    ? 'Loading projects...'
    : errorMessage
      ? 'Could not load projects'
      : `${projects?.length ?? 0} ${projects?.length === 1 ? 'project' : 'projects'}`

  return (
    <main className="app-shell">
      <Header user={user} onLogout={onLogout} title="Projects" subtitle={subtitle}>
        {canCreate && <CreateProjectDialog onCreated={handleCreated} />}
      </Header>

      {createSuccess && <p className="success-message" role="status">{createSuccess}</p>}
      {loading && <p className="loading" role="status">Loading projects...</p>}

      {!loading && errorMessage && (
        <div className="form-error" role="alert">
          <p>{errorMessage}</p>
          <button type="button" className="link-button" onClick={() => setRefreshKey((key) => key + 1)}>
            Retry
          </button>
        </div>
      )}

      {!loading && !errorMessage && projects !== null && projects.length === 0 && (
        <div className="empty-state">
          <h2>{canCreate ? 'No projects yet' : 'No projects to show'}</h2>
          <p>
            {canCreate
              ? 'Create your first project to get started.'
              : 'You do not have access to any projects yet.'}
          </p>
        </div>
      )}

      {!loading && !errorMessage && projects !== null && projects.length > 0 && (
        <section className="projects" aria-label="Project list">
          <div className="filters">
            <label className="search">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <circle cx="10" cy="10" r="7.5" />
                <path d="m16 16 6 6" />
              </svg>
              <input type="search" aria-label="Search projects" placeholder="Search projects..."
                value={query} onChange={event => setQuery(event.target.value)} />
            </label>
            <label className="status-filter">
              <select aria-label="Filter by status" value={status} onChange={event => setStatus(event.target.value)}>
                <option value="">All statuses</option>
                {projectStatuses.map(value => (
                  <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>
                ))}
              </select>
              <span className="chevron" />
            </label>
          </div>
          <table>
            <thead>
              <tr>
                <th>Project name</th>
                <th>Status</th>
                <th className="project-member-count">Members</th>
                <th className="project-created">Created</th>
                <th className="project-updated">Last updated</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {filtered.map(project => (
                <tr key={project.id}>
                  <td>
                    <button className="project-link" onClick={() => onOpenProject(project.id)}>
                      <span className="project-title">
                        <strong>{project.name}</strong>
                        <small>{project.description || project.slug}</small>
                      </span>
                    </button>
                  </td>
                  <td><span className={`status-pill ${project.status}`}>{project.status}</span></td>
                  <td className="project-member-count">{project.member_count}</td>
                  <td className="project-created">{date.format(new Date(project.created_at))}</td>
                  <td className="project-updated">{date.format(new Date(project.updated_at))}</td>
                  <td>
                    <Menu label={`Actions for ${project.name}`} trigger="•••">
                      <button onClick={() => onOpenProject(project.id)}>Open project</button>
                      <a href={`/projects/${project.id}`} target="_blank" rel="noopener">Open in new tab</a>
                    </Menu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filtered.length && (
            <div className="no-results">
              No matching projects.{' '}
              <button className="link-button" onClick={() => { setQuery(''); setStatus('') }}>
                Clear filters
              </button>
            </div>
          )}
          <footer role="status">
            Showing {filtered.length} of {projects.length} {projects.length === 1 ? 'project' : 'projects'}
          </footer>
        </section>
      )}
    </main>
  )
}
