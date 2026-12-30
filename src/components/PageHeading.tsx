import type { ReactNode } from 'react'

type Props = {
  title: string
  subtitle?: string
  count?: number
  children?: ReactNode
}

export function PageHeading({ title, subtitle, count, children }: Props) {
  return (
    <header className="app-header">
      <div>
        <div className="page-title">
          <h1>{title}</h1>
          {count !== undefined && <span className="page-count">{count}</span>}
        </div>
        {subtitle && <p className="subtitle">{subtitle}</p>}
      </div>
      {children && <div className="app-header-actions">{children}</div>}
    </header>
  )
}
