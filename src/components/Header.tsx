import { Docs } from './Docs'
import { Brand } from './Brand'
import { Menu } from './Menu'
import { initials } from '../lib/initials'
import { useState, type ReactNode } from 'react'
import { ApiError } from '../lib/http'
import type { User } from '../lib/user'

type HeaderProps = {
  user: User
  onLogout: () => Promise<void>
  title: string
  subtitle?: string
  children?: ReactNode
}

export function Header({ user, onLogout, title, subtitle, children }: HeaderProps) {
  const [signingOut, setSigningOut] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleLogout() {
    setSigningOut(true)
    setErrorMessage('')
    try {
      await onLogout()
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Cannot sign out now. Try again later.',
      )
      setSigningOut(false)
    }
  }

  return (
    <header>
      <div className="topbar">
        <a href="/projects"><Brand /></a>
        <Docs />
        <Menu label={`Account for ${user.name}`} trigger={<>
          <span className="avatar">{initials(user.name)}</span>
          <span className="user-name">{user.name}</span>
          <span className="chevron" />
        </>}>
          <strong>{user.name}</strong>
          <span>{user.email}</span>
          <button onClick={handleLogout} disabled={signingOut}>
            {signingOut ? 'Signing out...' : 'Sign out'}
          </button>
        </Menu>
      </div>
      {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
      <div className="app-header">
        <div>
          <h1>{title}</h1>
          {subtitle && <p className="subtitle">{subtitle}</p>}
        </div>
        <div className="app-header-actions">{children}</div>
      </div>
    </header>
  )
}
