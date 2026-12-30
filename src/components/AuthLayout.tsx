import type { ReactNode } from 'react'
import { Brand } from './Brand'

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth-layout">
      <div className="auth-visual" aria-hidden="true">
        <div className="auth-art"><i /><i /><i /><i /><i /></div>
      </div>
      <div className="auth-content">
        <section className="auth-card">
          <Brand />
          {children}
        </section>
      </div>
    </main>
  )
}
