import { workspacePaths, type WorkspaceView } from '../lib/workspace'
import { WorkspaceLink } from './WorkspaceLink'

type Props = {
  current: WorkspaceView
  showMembers: boolean
  navigate: (path: string) => void
}

export function WorkspaceNavigation({ current, showMembers, navigate }: Props) {
  return (
    <nav className="workspace-nav" aria-label="Workspace">
      <WorkspaceLink href={workspacePaths.projects} navigate={navigate}
        aria-current={current === 'projects' ? 'page' : undefined}>Projects</WorkspaceLink>
      {showMembers && (
        <WorkspaceLink href={workspacePaths.members} navigate={navigate}
          aria-current={current === 'members' ? 'page' : undefined}>Members</WorkspaceLink>
      )}
    </nav>
  )
}
