import { useId, useState } from 'react'

type FieldProps = {
  label: string
  type?: string
  value: string
  error?: string
  autoComplete?: string
  disabled?: boolean
  revealable?: boolean
  maxLength?: number
  onChange: (value: string) => void
}

function EyeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function EyeOffIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M2 12s3.5-7 10-7c2.2 0 4.2.7 6 1.9M22 12s-3.5 7-10 7c-2.2 0-4.2-.7-6-1.9" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      <path d="M4 4l16 16" />
    </svg>
  )
}

export function Field({
  label,
  type = 'text',
  value,
  error,
  autoComplete,
  disabled,
  revealable = false,
  maxLength,
  onChange,
}: FieldProps) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const inputType = revealable && visible ? 'text' : type

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {revealable ? (
        <div className="field-control">
          <input
            id={id}
            type={inputType}
            value={value}
            autoComplete={autoComplete}
            disabled={disabled}
            maxLength={maxLength}
            aria-invalid={Boolean(error)}
            onChange={(event) => onChange(event.target.value)}
          />
          <button
            type="button"
            className="field-toggle"
            onClick={() => setVisible((prev) => !prev)}
            disabled={disabled}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            title={visible ? 'Hide password' : 'Show password'}
          >
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>
      ) : (
        <input
          id={id}
          type={type}
          value={value}
          autoComplete={autoComplete}
          disabled={disabled}
          maxLength={maxLength}
          aria-invalid={Boolean(error)}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {error && <p className="field-error">{error}</p>}
    </div>
  )
}