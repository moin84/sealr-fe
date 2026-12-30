import { ListSelect, SearchField } from '../components/ListFilters'
import { useEffect, useRef, useState } from 'react'
import { PageHeading } from '../components/PageHeading'
import { Pagination } from '../components/Pagination'
import { SortColumn, type SortDirection } from '../components/SortColumn'
import { WorkspaceInvitationDialog } from '../components/WorkspaceInvitationDialog'
import { AssignWorkspaceProjectsDialog } from '../components/AssignWorkspaceProjectsDialog'
import { initials } from '../lib/initials'
import { getWorkspaceMembers, type WorkspaceMember } from '../features/members/api'
import { useServerPage } from '../features/pagination/useServerPage'
import { ApiError } from '../lib/http'

const pageSize = 20

export function WorkspaceMembersPage({ visible }: { visible: boolean }) {
  const [items, setItems] = useState<WorkspaceMember[] | null>(null)
  const [total, setTotal] = useState(0)
  const [overallTotal, setOverallTotal] = useState(0)
  const [pendingCount, setPendingCount] = useState(0)
  const [superAdmin, setSuperAdmin] = useState<WorkspaceMember | null>(null)
  const [selectedMembers, setSelectedMembers] = useState<WorkspaceMember[]>([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const [sort, setSort] = useState<SortDirection>()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const selectAllRef = useRef<HTMLInputElement>(null)

  const apiSort = sort === 'ascending' ? 'name-asc' : sort === 'descending' ? 'name-desc' : ''
  const filterKey = `${query}\u0000${status}\u0000${apiSort}\u0000${refreshKey}`
  const { page, pageCount, offset, setPage } = useServerPage(total, pageSize, filterKey)

  function refreshMembers() {
    setError('')
    setSuccess('')
    setRefreshKey(key => key + 1)
  }

  function handleAssigned() {
    refreshMembers()
    setSuccess('Project assignments updated.')
  }

  useEffect(() => {
    if (!visible) return

    let active = true
    getWorkspaceMembers({ limit: pageSize, offset, q: query, status, sort: apiSort }).then(
      (result) => {
        if (!active) return
        setItems(result.items)
        setTotal(result.total)
        setOverallTotal(result.overall_total)
        setPendingCount(result.pending_count)
        setSuperAdmin(result.super_admin)
        setError('')
      },
      (failure) => {
        if (!active) return
        setError(failure instanceof ApiError ? failure.message : 'Cannot load members. Try again.')
      },
    )
    return () => {
      active = false
    }
  }, [visible, offset, query, status, apiSort, refreshKey])

  const selectedIds = new Set(selectedMembers.map(member => member.id))
  const allSelected = items !== null && items.length > 0 && items.every(member => selectedIds.has(member.id))
  const someSelected = items !== null && items.some(member => selectedIds.has(member.id)) && !allSelected
  const hasFilters = query.trim() !== '' || status !== ''
  const headerCount = overallTotal + (superAdmin ? 1 : 0)
  const loading = items === null && !error

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = someSelected
  }, [someSelected, error])

  function toggleSelectAll() {
    if (!items) return
    setSelectedMembers(current => {
      if (allSelected) {
        const ids = new Set(current.map(member => member.id))
        items.forEach(member => ids.delete(member.id))
        return current.filter(member => ids.has(member.id))
      }
      const map = new Map(current.map(member => [member.id, member]))
      items.forEach(member => map.set(member.id, member))
      return [...map.values()]
    })
  }

  function toggleMember(member: WorkspaceMember) {
    setSelectedMembers(current => current.some(existing => existing.id === member.id)
      ? current.filter(existing => existing.id !== member.id)
      : [...current, member])
  }

  return (
    <div className="workspace-view" hidden={!visible}>
      <PageHeading title="Members" count={items === null ? undefined : headerCount}
        subtitle={pendingCount > 0 ? `${pendingCount} pending signup` : undefined}>
        <AssignWorkspaceProjectsDialog members={selectedMembers} onAssigned={handleAssigned} />
        <WorkspaceInvitationDialog onInvited={refreshMembers} />
      </PageHeading>

      {success && <p className="success-message" role="status">{success}</p>}
      {error && (
        <div className="form-error" role="alert">
          <p>{error}</p>
          <button type="button" className="link-button" onClick={refreshMembers}>Retry</button>
        </div>
      )}
      {loading && <p className="loading" role="status">Loading members…</p>}

      {!loading && !error && overallTotal === 0 && !superAdmin && (
        <div className="empty-state"><h2>No workspace members</h2></div>
      )}

      {!loading && !error && (overallTotal > 0 || superAdmin) && (
        <div className="workspace-panel workspace-roster">
          <div className="list-toolbar">
            <SearchField label="Search members" placeholder="Search members…" value={query} onChange={setQuery} />
            <ListSelect label="Filter by status" value={status} onChange={setStatus}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="pending">Pending signup</option>
            </ListSelect>
          </div>

          <div className="table-wrap" tabIndex={0} role="region" aria-label="Workspace members table">
            <table role="table" className="member-table" aria-label="Workspace members">
              <thead role="rowgroup">
                <tr role="row">
                  <th role="columnheader" scope="col" className="workspace-select-column">
                    <input ref={selectAllRef} type="checkbox" aria-label="Select all on this page"
                      checked={allSelected} onChange={toggleSelectAll} />
                  </th>
                  <SortColumn label="Name / email" direction={sort} onSort={setSort} />
                  <th role="columnheader" scope="col">Role</th>
                  <th role="columnheader" scope="col">Status</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {superAdmin && (
                  <tr role="row" key={superAdmin.id} className="super-admin-row">
                    <td role="cell" className="workspace-select-column">
                      <input type="checkbox" disabled
                        aria-label={`${superAdmin.name || superAdmin.email} is a super admin and cannot be assigned to projects`} />
                    </td>
                    <td role="cell">
                      <div className="workspace-identity">
                        <span className="workspace-avatar member-avatar" aria-hidden="true">{initials(superAdmin.name || superAdmin.email)}</span>
                        <div>
                          <strong className="member-name">{superAdmin.name || superAdmin.email}</strong>
                          {superAdmin.name && <small>{superAdmin.email}</small>}
                        </div>
                      </div>
                    </td>
                    <td role="cell">Super admin</td>
                    <td role="cell">
                      <span className={`status-pill ${superAdmin.status === 'pending' ? 'invited' : superAdmin.status}`}>
                        {superAdmin.status === 'pending' ? 'Pending signup' : superAdmin.status}
                      </span>
                    </td>
                  </tr>
                )}
                {(items ?? []).map(member => (
                  <tr role="row" key={member.id} className={selectedIds.has(member.id) ? 'selected-row' : undefined}>
                    <td role="cell" className="workspace-select-column">
                      <input type="checkbox" aria-label={`Select ${member.name || member.email}`}
                        checked={selectedIds.has(member.id)}
                        onChange={() => toggleMember(member)} />
                    </td>
                    <td role="cell">
                      <div className="workspace-identity">
                        <span className="workspace-avatar member-avatar" aria-hidden="true">{initials(member.name || member.email)}</span>
                        <div>
                          <strong className="member-name">{member.name || member.email}</strong>
                          {member.name && <small>{member.email}</small>}
                        </div>
                      </div>
                    </td>
                    <td role="cell">{member.role === 'super_admin' ? 'Super admin' : 'Member'}</td>
                    <td role="cell">
                      <span className={`status-pill ${member.status === 'pending' ? 'invited' : member.status}`}>
                        {member.status === 'pending' ? 'Pending signup' : member.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {total === 0 && (
            <div className="no-results">
              {hasFilters ? (
                <>No members match your filters.{' '}
                  <button className="link-button" onClick={() => { setQuery(''); setStatus('') }}>
                    Clear filters
                  </button>
                </>
              ) : (
                'No other members yet.'
              )}
            </div>
          )}

          <Pagination page={page} pageCount={pageCount} total={total} start={total === 0 ? 0 : offset + 1}
            end={Math.min(offset + pageSize, total)} onChange={setPage} label="Workspace members" />
          {superAdmin && <p className="member-pinned-note">The super admin is pinned above the member list.</p>}
        </div>
      )}
    </div>
  )
}