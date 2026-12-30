type Props = {
  page: number
  pageCount: number
  total: number
  start: number
  end: number
  onChange: (page: number) => void
  label?: string
}

export function Pagination({ page, pageCount, total, start, end, onChange, label = 'items' }: Props) {
  if (total <= 0) return null
  return (
    <nav className="pagination" aria-label={label}>
      <p className="pagination-status" role="status">Showing {start}–{end} of {total}</p>
      {pageCount > 1 && (
        <div className="pagination-actions">
          <button type="button" className="button-secondary" disabled={page <= 1}
            onClick={() => onChange(page - 1)}>Previous</button>
          <span className="pagination-page">Page {page} of {pageCount}</span>
          <button type="button" className="button-secondary" disabled={page >= pageCount}
            onClick={() => onChange(page + 1)}>Next</button>
        </div>
      )}
    </nav>
  )
}