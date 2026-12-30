import type { ReactNode } from 'react'

type SearchFieldProps = {
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
}

export function SearchField({ label, placeholder, value, onChange }: SearchFieldProps) {
  return (
    <label className="list-search">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 4 4" strokeLinecap="round" />
      </svg>
      <input type="search" aria-label={label} placeholder={placeholder} value={value}
        onChange={event => onChange(event.target.value)} />
    </label>
  )
}

type ListSelectProps = {
  label: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
}

export function ListSelect({ label, value, onChange, children }: ListSelectProps) {
  return (
    <label className="list-select">
      <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
        {children}
      </select>
      <span className="chevron" aria-hidden="true" />
    </label>
  )
}
