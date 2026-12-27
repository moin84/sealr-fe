import { Brand } from '../components/Brand'
import { useState, type FormEvent } from 'react'
import { Field } from '../components/Field'
import { getLoginErrors } from '../features/login/schema'
import { login } from '../features/login/api'
import { ApiError } from '../lib/http'
import type { User } from '../lib/user'
import { clearFieldError } from '../lib/zodErrors'

type Status = 'idle' | 'loading' | 'error'

type LoginPageProps = {
  onGoToSignup: () => void
  onLogin: (user: User) => void
}

export function LoginPage({ onGoToSignup, onLogin }: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<Status>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const errors = getLoginErrors({ email, password })
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setErrorMessage('')
      setStatus('idle')
      return
    }

    setStatus('loading')
    setErrorMessage('')
    try {
      const signedInUser = await login({ email: email.trim(), password })
      onLogin(signedInUser)
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Cannot sign in now. Try again later.',
      )
      setStatus('error')
    }
  }

  return (
    <main className="auth-card">
      <Brand />
      <h1>Sign in</h1>
      <p className="subtitle">Welcome back. Enter your details to continue.</p>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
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
          autoComplete="current-password"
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
          {status === 'loading' ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <p className="switch">
        Have an invitation?{' '}
        <button type="button" className="link-button" onClick={onGoToSignup}>
          Join Sealr
        </button>
      </p>
    </main>
  )
}
