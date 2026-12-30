import { Header } from './components/Header'
import { PageHeading } from './components/PageHeading'
import { WorkspaceLink } from './components/WorkspaceLink'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { JoinPage } from './pages/JoinPage'
import { LoginPage } from './pages/LoginPage'
import { ProjectDetailPage } from './pages/ProjectDetailPage'
import { WorkspaceMembersPage } from './pages/WorkspaceMembersPage'
import { ProjectListPage } from './pages/ProjectListPage'
import { getCurrentUser, getPermissions, emptyPermissions, logout, type Permissions } from './features/session/api'
import type { User } from './lib/user'
import { workspacePaths } from './lib/workspace'

type Route =
  | { name: 'login' }
  | { name: 'join'; invitationCode: string | null }
  | { name: 'forgot-password' }
  | { name: 'projects' }
  | { name: 'members' }
  | { name: 'project'; projectId: string }
  | { name: 'unknown' }

function parseRoute({ pathname, search, hash }: Pick<Location, 'pathname' | 'search' | 'hash'>): Route {
  if (pathname === '/forgot-password') return { name: 'forgot-password' }
  if (pathname === '/join') return { name: 'join', invitationCode: new URLSearchParams(search).get('code') }
  if (pathname === '/home') return { name: hash === '#members' ? 'members' : 'projects' }
  if (pathname === '/members') return { name: 'members' }
  if (pathname === '/projects') return { name: 'projects' }
  if (pathname.startsWith('/projects/')) {
    try {
      const projectId = decodeURIComponent(pathname.slice('/projects/'.length))
      if (projectId) return { name: 'project', projectId }
    } catch {
      return { name: 'unknown' }
    }
  }
  if (pathname === '/login' || pathname === '/') return { name: 'login' }
  return { name: 'unknown' }
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [permissions, setPermissions] = useState<Permissions | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location))

  const navigate = useCallback((path: string, replace = false) => {
    if (replace) window.history.replaceState({}, '', path)
    else {
      const { pathname, search, hash } = window.location
      if (path === pathname + search + hash) return
      window.history.pushState({}, '', path)
      window.scrollTo(0, 0)
    }
    setRoute(parseRoute(window.location))
  }, [])

  const syncRoute = useCallback(
    (next: Route, isAuthenticated: boolean) => {
      if (isAuthenticated) {
        if (next.name === 'login' || next.name === 'join' || next.name === 'forgot-password' || next.name === 'unknown') {
          navigate(workspacePaths.projects, true)
        } else if (next.name === 'projects' || next.name === 'members') {
          const canonical = workspacePaths[next.name]
          if (window.location.pathname !== canonical) navigate(canonical, true)
        }
        return
      }
      if (
        next.name === 'projects' ||
        next.name === 'members' ||
        next.name === 'project' ||
        next.name === 'unknown'
      ) {
        navigate('/login', true)
      }
    },
    [navigate],
  )

  const userRef = useRef(user)
  useEffect(() => {
    userRef.current = user
  }, [user])

  const syncRouteRef = useRef(syncRoute)
  useEffect(() => {
    syncRouteRef.current = syncRoute
  }, [syncRoute])

  useEffect(() => {
    let active = true
    async function restoreSession() {
      const found = await getCurrentUser()
      if (!active) return
      const next = found ? await getPermissions().catch(() => emptyPermissions) : null
      if (!active) return

      syncRoute(parseRoute(window.location), Boolean(found))
      setUser(found)
      setPermissions(next)
      setCheckingSession(false)
    }

    void restoreSession()
    return () => {
      active = false
    }
  }, [syncRoute])

  useEffect(() => {
    function handlePopState() {
      const next = parseRoute(window.location)
      setRoute(next)
      syncRouteRef.current(next, Boolean(userRef.current))
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const handleLogin = useCallback(
    async (found: User) => {
      const next = await getPermissions().catch(() => emptyPermissions)
      setPermissions(next)
      setUser(found)
      navigate(workspacePaths.projects)
    },
    [navigate],
  )

  const handleSignupComplete = useCallback(() => {
    setUser(null)
    navigate('/login', true)
  }, [navigate])

  const handleLogout = useCallback(async () => {
    await logout()
    setUser(null)
    setPermissions(null)
    navigate('/login', true)
  }, [navigate])

  if (checkingSession) {
    return (
      <main className="session-loading" role="status">Loading Sealr…</main>
    )
  }

  if (!user) {
    if (route.name === 'forgot-password') {
      return <ForgotPasswordPage onGoToLogin={() => navigate('/login', true)} />
    }
    if (route.name === 'join') {
      return (
        <JoinPage
          key={route.invitationCode === null ? 'manual' : `invite-${route.invitationCode}`}
          invitationCode={route.invitationCode}
          onGoToLogin={() => navigate('/login')}
          onSignedUp={() => void handleSignupComplete()}
        />
      )
    }
    return <LoginPage onGoToSignup={() => navigate('/join')} onForgotPassword={() => navigate('/forgot-password')} onLogin={handleLogin} />
  }

  return <Workspace user={user} permissions={permissions ?? emptyPermissions} route={route}
    onLogout={handleLogout} navigate={navigate} />
}

type WorkspaceProps = {
  user: User
  permissions: Permissions
  route: Route
  onLogout: () => Promise<void>
  navigate: (path: string) => void
}

function Workspace({ user, permissions, route, onLogout, navigate }: WorkspaceProps) {
  const showMembers = route.name === 'members'
  const showProjects = !showMembers && route.name !== 'project'
  const content = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    // Browser history can switch views while a native dialog is open.
    content.current?.querySelectorAll<HTMLDialogElement>('[hidden] dialog[open]')
      .forEach(dialog => dialog.close())
  }, [route])

  return (
    <div className="app-shell">
      <Header user={user} onLogout={onLogout} workspace={showMembers ? 'members' : 'projects'}
        showMembers={permissions.can_manage_members} navigate={navigate} />
      <main ref={content}>
        <ProjectListPage visible={showProjects} permissions={permissions}
          onOpenProject={projectId => navigate(`/projects/${encodeURIComponent(projectId)}`)} />

        {permissions.can_manage_members ? (
          <WorkspaceMembersPage visible={showMembers} />
        ) : showMembers && (
          <div className="workspace-view">
            <PageHeading title="Members" />
            <div className="form-error" role="alert">
              <p>A super-admin account is required.</p>
              <WorkspaceLink className="link-button" href={workspacePaths.projects} navigate={navigate}>
                Back to projects
              </WorkspaceLink>
            </div>
          </div>
        )}

        {route.name === 'project' && (
          <ProjectDetailPage key={route.projectId} projectId={route.projectId} user={user}
            permissions={permissions} onBack={() => navigate(workspacePaths.projects)} />
        )}
      </main>
    </div>
  )
}

export default App
