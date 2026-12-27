import type { ProjectPermissions } from '../features/projects/api'

type PermissionChipsProps = {
  permissions: ProjectPermissions
}

const permissionItems: Array<[keyof ProjectPermissions, string]> = [
  ['view', 'View'],
  ['update', 'Update'],
  ['add', 'Add'],
  ['delete', 'Delete'],
]

export function PermissionChips({ permissions }: PermissionChipsProps) {
  return (
    <div className="permissions">
      {permissionItems.map(([key, label]) => (
        <span
          key={key}
          className={`permission ${permissions[key] ? 'on' : 'off'}`}
        >
          {label}
        </span>
      ))}
    </div>
  )
}