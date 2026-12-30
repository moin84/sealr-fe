import { useState, type FormEvent } from 'react'
import { AuthLayout } from '../components/AuthLayout'
import { Field } from '../components/Field'
import { resetPassword } from '../features/session/api'
import { ApiError } from '../lib/http'

export function ForgotPasswordPage({ onGoToLogin }: { onGoToLogin: () => void }) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await resetPassword(email.trim(), code.trim(), password)
      setCode('')
      setPassword('')
      setSuccess(true)
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : 'Cannot reset your password. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <h1>Reset password</h1>
      {success ? (
        <p className="subtitle" role="status">Password reset. Sign in with your new password.</p>
      ) : (
        <>
          <p className="subtitle">Enter your email and an unexpired invitation or recovery code.</p>
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <Field label="Email" type="email" autoComplete="username" value={email} disabled={busy} onChange={setEmail} />
            <Field label="Invitation or recovery code" type="password" autoComplete="off" value={code} disabled={busy} onChange={setCode} />
            <Field label="New password" type="password" autoComplete="new-password" revealable value={password} disabled={busy} onChange={setPassword} />
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" disabled={busy || !email.trim() || !code.trim() || !password}>
              {busy ? 'Resetting…' : 'Reset password'}
            </button>
          </form>
        </>
      )}
      <p className="switch">
        <button type="button" className="link-button" disabled={busy} onClick={onGoToLogin}>Back to sign in</button>
      </p>
    </AuthLayout>
  )
}
