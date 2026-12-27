import { Brand } from '../components/Brand'
import { useState, type FormEvent } from 'react'
import { Field } from '../components/Field'
import { getRegisterErrors } from '../features/register/schema'
import { register } from '../features/register/api'
import { ApiError } from '../lib/http'
import { clearFieldError } from '../lib/zodErrors'

type Status = 'idle' | 'loading' | 'error'

type JoinPageProps = {
  onGoToLogin: () => void
  onSignedUp: () => void
}

function initialCode(): string {
  return new URLSearchParams(window.location.search).get('code') ?? ''
}

export function JoinPage({ onGoToLogin, onSignedUp }: JoinPageProps) {
  const [code, setCode] = useState(initialCode)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<Status>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const errors = getRegisterErrors({ name, email, password, code })
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setErrorMessage('')
      setStatus('idle')
      return
    }

    setStatus('loading')
    setErrorMessage('')
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        code: code.trim(),
      })
      onSignedUp()
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Cannot sign up now. Try again later.',
      )
      setStatus('error')
    }
  }

  return (
    <main className="auth-card">
      <Brand />
      <h1>Create your account</h1>
      <p className="subtitle">Enter your invitation code and details to join.</p>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <Field
          label="Invitation code"
          autoComplete="off"
          value={code}
          error={fieldErrors.code}
          disabled={status === 'loading'}
          onChange={(value) => {
            setCode(value)
            setFieldErrors((prev) => clearFieldError(prev, 'code'))
          }}
        />
        <Field
          label="Name"
          autoComplete="name"
          value={name}
          error={fieldErrors.name}
          disabled={status === 'loading'}
          onChange={(value) => {
            setName(value)
            setFieldErrors((prev) => clearFieldError(prev, 'name'))
          }}
        />
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          error={fieldErrors.email}
          disabled={status === 'loading'}
          onChange={(value) => {
            setEmail(value)
            setFieldErrors((prev) => clearFieldError(prev, 'email'))
          }}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="new-password"
          revealable
          value={password}
          error={fieldErrors.password}
          disabled={status === 'loading'}
          onChange={(value) => {
            setPassword(value)
            setFieldErrors((prev) => clearFieldError(prev, 'password'))
          }}
        />

        {status === 'error' && (
          <p className="form-error" role="alert">
            {errorMessage}
          </p>
        )}

        <button type="submit" disabled={status === 'loading'}>
          {status === 'loading' ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="switch">
        Already have an account?{' '}
        <button type="button" className="link-button" onClick={onGoToLogin}>
          Sign in
        </button>
      </p>
    </main>
  )
}
