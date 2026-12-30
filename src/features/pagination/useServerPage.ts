import { useState } from 'react'

export type Paginated<T> = {
  items: T[]
  total: number
  limit: number
  offset: number
  has_more: boolean
}

export function useServerPage(total: number, pageSize: number, resetKey: string | number) {
  const [state, setState] = useState({ page: 1, resetKey })
  const requested = state.resetKey === resetKey ? state.page : 1
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(requested, pageCount)
  const offset = (page - 1) * pageSize
  return {
    page,
    pageCount,
    offset,
    setPage: (next: number) => setState({ page: next, resetKey }),
  }
}