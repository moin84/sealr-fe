import type { SortDirection } from '../../components/SortColumn'

export function sortMembersByName<T extends { name: string }>(
  members: readonly T[],
  direction?: SortDirection,
): readonly T[] {
  if (!direction) return members
  return [...members].sort((left, right) => {
    if (!left.name || !right.name) return Number(!left.name) - Number(!right.name)
    const comparison = left.name.localeCompare(right.name, undefined, { sensitivity: 'base' })
    return direction === 'ascending' ? comparison : -comparison
  })
}
