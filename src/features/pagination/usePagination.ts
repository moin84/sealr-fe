import { useMemo, useState } from 'react'

export function usePagination<T>(items: readonly T[], pageSize: number, resetKey: string | number) {
  const [state, setState] = useState({ page: 1, resetKey })
  const requestedPage = state.resetKey === resetKey ? state.page : 1
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const page = Math.min(requestedPage, pageCount)
  const start = (page - 1) * pageSize
  const pageItems = useMemo(
    () => items.slice(start, start + pageSize),
    [items, start, pageSize],
  )

  function setPage(next: number) {
    setState({ page: next, resetKey })
  }

  return {
    page,
    pageCount,
    pageItems,
    total: items.length,
    start: items.length === 0 ? 0 : start + 1,
    end: Math.min(start + pageSize, items.length),
    setPage,
  }
}