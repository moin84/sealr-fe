import { Docs } from './Docs'
import { Brand } from './Brand'
import { WorkspaceNavigation } from './WorkspaceNavigation'
import { workspacePaths, type WorkspaceView } from '../lib/workspace'
import { Menu } from './Menu'
import { WorkspaceLink } from './WorkspaceLink'
import { UpdatePasswordDialog } from './UpdatePasswordDialog'
import { initials } from '../lib/initials'
import { useRef, useState } from 'react'
import { ApiError } from '../lib/http'
import type { User } from '../lib/user'

type HeaderProps = {
  user: User
  onLogout: () => Promise<void>
  workspace: WorkspaceView
  showMembers: boolean
  navigate: (path: string) => void
}

export function Header({ user, onLogout, workspace, showMembers, navigate }: HeaderProps) {
  const passwordDialog = useRef<HTMLDialogElement>(null)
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
    <header className="workspace-header">
      <div className="topbar">
        <WorkspaceLink className="topbar-brand" href={workspacePaths.projects} navigate={navigate}><Brand /></WorkspaceLink>
        <WorkspaceNavigation current={workspace} showMembers={showMembers} navigate={navigate} />
        <Docs />
        <Menu label={`Account for ${user.name}`} trigger={<>
          <span className="avatar">{initials(user.name)}</span>
        </>}>
          <strong>{user.name}</strong>
          <span>{user.email}</span>
          <button type="button" onClick={() => passwordDialog.current?.showModal()} disabled={signingOut}>
            Update password
          </button>
          <button type="button" onClick={handleLogout} disabled={signingOut}>
            {signingOut ? 'Signing out...' : 'Sign out'}
          </button>
        </Menu>
      </div>
      <UpdatePasswordDialog dialog={passwordDialog} />
      {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
    </header>
  )
}
