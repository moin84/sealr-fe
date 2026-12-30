import type { SecretMetadata } from './api'

export type SecretSort = {
  field: 'key' | 'created_at'
  direction: 'ascending' | 'descending'
}

const keys = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

export function sortSecrets(secrets: SecretMetadata[], { field, direction }: SecretSort) {
  const order = direction === 'ascending' ? 1 : -1
  return secrets.toSorted((left, right) => {
    const byKey = keys.compare(left.key, right.key) || left.key.localeCompare(right.key)
    return field === 'key'
      ? order * byKey
      : order * (Date.parse(left.created_at) - Date.parse(right.created_at)) || byKey
  })
}
