export type SortDirection = 'ascending' | 'descending'

type SortColumnProps = {
  label: string
  direction?: SortDirection
  onSort: (direction: SortDirection) => void
}

export function SortColumn({ label, direction, onSort }: SortColumnProps) {
  const next = direction === 'ascending' ? 'descending' : 'ascending'
  const arrow = direction === 'ascending' ? '↑' : direction === 'descending' ? '↓' : '↕'

  return (
    <th role="columnheader" scope="col" aria-sort={direction}>
      <button type="button" className="sort-heading" onClick={() => onSort(next)}>
        {label} <span aria-hidden="true">{arrow}</span>
      </button>
    </th>
  )
}
