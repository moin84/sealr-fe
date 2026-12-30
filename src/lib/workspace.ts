export const workspacePaths = {
  projects: '/projects',
  members: '/members',
} as const

export type WorkspaceView = keyof typeof workspacePaths
