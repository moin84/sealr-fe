import type { ProjectInvitation } from './features/projects/api'
import { Brand } from './components/Brand'
import { useCallback, useEffect, useRef, useState } from 'react'
import { JoinPage } from './pages/JoinPage'
import { LoginPage } from './pages/LoginPage'
import { ProjectDetailPage } from './pages/ProjectDetailPage'
import { ProjectListPage } from './pages/ProjectListPage'
import { getCurrentUser, getPermissions, emptyPermissions, logout, type Permissions } from './features/session/api'
import type { User } from './lib/user'

type Route =
  | { name: 'login' }
  | { name: 'join' }
  | { name: 'projects' }
  | { name: 'project'; projectId: string }
  | { name: 'unknown' }

function parseRoute(pathname: string): Route {
  if (pathname === '/join') return { name: 'join' }
  if (pathname === '/projects') return { name: 'projects' }
  if (pathname.startsWith('/projects/')) {
    const projectId = decodeURIComponent(pathname.slice('/projects/'.length))
    if (projectId) return { name: 'project', projectId }
  }
  if (pathname === '/login' || pathname === '/') return { name: 'login' }
  return { name: 'unknown' }
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [permissions, setPermissions] = useState<Permissions>(emptyPermissions)
  const [checkingSession, setCheckingSession] = useState(true)
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.pathname))

  const navigate = useCallback((path: string, replace = false) => {
    if (replace) window.history.replaceState({}, '', path)
    else window.history.pushState({}, '', path)
    setRoute(parseRoute(path))
  }, [])

  const syncRoute = useCallback(
    (next: Route, isAuthenticated: boolean) => {
      if (isAuthenticated) {
        if (next.name === 'login' || next.name === 'join' || next.name === 'unknown') {
          navigate('/projects', true)
        }
        return
      }
      if (
        next.name === 'projects' ||
        next.name === 'project' ||
        next.name === 'unknown'
      ) {
        navigate('/login', true)
      }
    },
    [navigate],
  )

  const invitationLinks = useRef(new Map<string, ProjectInvitation>())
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
    getCurrentUser().then((found) => {
      if (!active) return
      setUser(found)
      setCheckingSession(false)
      syncRoute(parseRoute(window.location.pathname), Boolean(found))
      if (found) {
        getPermissions().then(
          (next) => {
            if (active) setPermissions(next)
          },
          () => {
            if (active) setPermissions(emptyPermissions)
          },
        )
      } else {
        setPermissions(emptyPermissions)
      }
    })
    return () => {
      active = false
    }
  }, [syncRoute])

  useEffect(() => {
    function handlePopState() {
      const next = parseRoute(window.location.pathname)
      setRoute(next)
      syncRouteRef.current(next, Boolean(userRef.current))
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const handleLogin = useCallback(
    (found: User) => {
      setUser(found)
      getPermissions().then(
        (next) => setPermissions(next),
        () => setPermissions(emptyPermissions),
      )
      navigate('/projects')
    },
    [navigate],
  )

  const handleSignupComplete = useCallback(() => {
    setUser(null)
    navigate('/login', true)
  }, [navigate])

  const handleLogout = useCallback(async () => {
    await logout()
    invitationLinks.current.clear()
    setUser(null)
    navigate('/login', true)
  }, [navigate])

  if (checkingSession) {
    return (
      <main className="auth-card">
        <Brand />
        <p className="muted">Loading...</p>
      </main>
    )
  }

  if (!user) {
    if (route.name === 'join') {
      return (
        <JoinPage
          onGoToLogin={() => navigate('/login')}
          onSignedUp={() => void handleSignupComplete()}
        />
      )
    }
    return <LoginPage onGoToSignup={() => navigate('/join')} onLogin={handleLogin} />
  }

  if (route.name === 'projects') {
    return (
      <ProjectListPage
        user={user}
        permissions={permissions}
        onLogout={handleLogout}
        onOpenProject={(projectId) => navigate(`/projects/${projectId}`)}
      />
    )
  }

  if (route.name === 'project') {
    return (
      <ProjectDetailPage
        projectId={route.projectId}
        invitationLinks={invitationLinks}
        user={user}
        permissions={permissions}
        onLogout={handleLogout}
        onBack={() => navigate('/projects')}
      />
    )
  }

  return (
    <ProjectListPage
      user={user}
      permissions={permissions}
      onLogout={handleLogout}
      onOpenProject={(projectId) => navigate(`/projects/${projectId}`)}
    />
  )
}

export default App