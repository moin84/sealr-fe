import { ListSelect, SearchField } from '../components/ListFilters'
import { Menu } from '../components/Menu'
import { Pagination } from '../components/Pagination'
import { useEffect, useState } from 'react'
import { CreateProjectDialog } from '../components/CreateProjectDialog'
import { initials } from '../lib/initials'
import { PageHeading } from '../components/PageHeading'
import { projectStatuses, getProjects, type Project } from '../features/projects/api'
import { useServerPage } from '../features/pagination/useServerPage'
import { ApiError } from '../lib/http'
import type { Permissions } from '../features/session/api'

const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const pageSize = 20

type ProjectListPageProps = {
  visible: boolean
  permissions: Permissions
  onOpenProject: (projectId: string) => void
}

export function ProjectListPage({
  visible,
  permissions,
  onOpenProject,
}: ProjectListPageProps) {
  const [items, setItems] = useState<Project[] | null>(null)
  const [total, setTotal] = useState(0)
  const [errorMessage, setErrorMessage] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('created-desc')

  const filterKey = `${query}\u0000${status}\u0000${sort}`
  const { page, pageCount, offset, setPage } = useServerPage(total, pageSize, filterKey)

  useEffect(() => {
    if (!visible) return

    let active = true
    getProjects({ limit: pageSize, offset, q: query, status, sort }).then(
      (result) => {
        if (!active) return
        setItems(result.items)
        setTotal(result.total)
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
  }, [visible, offset, query, status, sort, refreshKey])

  useEffect(() => {
    if (!visible) return

    const refresh = () => setRefreshKey(key => key + 1)
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [visible])

  function handleCreated() {
    setPage(1)
    setQuery('')
    setStatus('')
    setRefreshKey(key => key + 1)
  }

  const loading = items === null && !errorMessage
  const hasFilters = query.trim() !== '' || status !== ''
  const start = total === 0 ? 0 : offset + 1
  const end = Math.min(offset + pageSize, total)
  const sortByName = sort.startsWith('name')
  const sortDirection = sort.endsWith('asc') ? 'ascending' : 'descending'
  const canCreate = permissions.can_create_projects
  const today = date.format(new Date())

  return (
    <div className="workspace-view" hidden={!visible}>
      <PageHeading title="Projects" count={items === null ? undefined : total}>
        {canCreate && <CreateProjectDialog onCreated={handleCreated} />}
      </PageHeading>

      {loading && <p className="loading" role="status">Loading projects...</p>}

      {!loading && errorMessage && (
        <div className="form-error" role="alert">
          <p>{errorMessage}</p>
          <button type="button" className="link-button" onClick={() => setRefreshKey((key) => key + 1)}>
            Retry
          </button>
        </div>
      )}

      {!loading && !errorMessage && items !== null && (
        <section className="workspace-panel projects" aria-label="Project list">
          <div className="list-toolbar">
            <SearchField label="Search projects" placeholder="Search projects…" value={query} onChange={setQuery} />
            <ListSelect label="Filter by status" value={status} onChange={setStatus}>
              <option value="">All statuses</option>
              {projectStatuses.map(value => (
                <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>
              ))}
            </ListSelect>
            <ListSelect label="Sort projects" value={sort} onChange={setSort}>
              <option value="created-desc">Newest first</option>
              <option value="created-asc">Oldest first</option>
              <option value="name-asc">Name A–Z</option>
              <option value="name-desc">Name Z–A</option>
            </ListSelect>
          </div>
          {items.length === 0 ? (
            <div className="empty-state" role="status">
              <span className="empty-state-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
                  <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
                </svg>
              </span>
              <h2>{hasFilters ? 'No matching projects' : 'No projects yet'}</h2>
              <p>{hasFilters
                ? 'Try a different search or status.'
                : canCreate
                  ? 'Create a project to start organizing your workspace.'
                  : 'Projects you have access to will appear here.'}</p>
              {hasFilters && (
                <button type="button" className="link-button" onClick={() => { setQuery(''); setStatus('') }}>
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="project-table">
              <table role="table" aria-label="Projects">
                <thead role="rowgroup">
                  <tr role="row">
                    <th role="columnheader" scope="col" aria-sort={sortByName ? sortDirection : undefined}>Project name</th>
                    <th role="columnheader" scope="col">Status</th>
                    <th role="columnheader" scope="col" className="project-member-count">Members</th>
                    <th role="columnheader" scope="col" className="project-created" aria-sort={sortByName ? undefined : sortDirection}>Created</th>
                    <th role="columnheader" scope="col" className="project-actions">Actions</th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {items.map(project => {
                    const createdAt = new Date(project.created_at)
                    const created = Number.isNaN(createdAt.getTime()) ? '—' : date.format(createdAt)
                    return (
                      <tr key={project.id} role="row">
                        <td role="cell" className="project-identity">
                          <button type="button" className="project-link" onClick={() => onOpenProject(project.id)}>
                            <span className="workspace-avatar project-avatar" aria-hidden="true">{initials(project.name)}</span>
                            <span className="project-title">
                              <strong>{project.name}</strong>
                              <small>{project.description || `/${project.slug}`}</small>
                            </span>
                          </button>
                        </td>
                        <td role="cell" className="project-status">
                          <span className="project-field-label" aria-hidden="true">Status</span>
                          <span className={`status-pill ${project.status}`}>{project.status}</span>
                        </td>
                        <td role="cell" className="project-member-count">
                          <span className="project-field-label" aria-hidden="true">Members</span>
                          {project.member_count}
                        </td>
                        <td role="cell" className="project-created">
                          <span className="project-field-label" aria-hidden="true">Created</span>
                          <time dateTime={project.created_at}>{created === today ? 'Today' : created}</time>
                        </td>
                        <td role="cell" className="project-actions">
                          <Menu label={`Actions for ${project.name}`} trigger={<span aria-hidden="true">⋯</span>}>
                            <button onClick={() => onOpenProject(project.id)}>Open project</button>
                            <a href={`/projects/${project.id}`} target="_blank" rel="noopener">Open in new tab</a>
                          </Menu>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={page} pageCount={pageCount} total={total} start={start} end={end}
            onChange={setPage} label="Projects" />
        </section>
      )}
    </div>
  )
}