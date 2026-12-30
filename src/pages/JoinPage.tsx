import { AuthLayout } from '../components/AuthLayout'
import { useEffect, useState, type FormEvent } from 'react'
import { Field } from '../components/Field'
import { lookupWorkspaceInvitation } from '../features/invitations/api'
import { getRegisterErrors } from '../features/register/schema'
import { register } from '../features/register/api'
import { ApiError } from '../lib/http'
import { clearFieldError } from '../lib/zodErrors'

type Status = 'idle' | 'loading' | 'error'

type JoinPageProps = {
  invitationCode: string | null
  onGoToLogin: () => void
  onSignedUp: () => void
}

export function JoinPage({ invitationCode, onGoToLogin, onSignedUp }: JoinPageProps) {
  const [manualCode, setCode] = useState('')
  const [invitedEmail, setInvitedEmail] = useState('')
  const [invitationError, setInvitationError] = useState('')
  const [name, setName] = useState('')
  const [manualEmail, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<Status>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  const fromInvitation = invitationCode !== null
  const code = invitationCode ?? manualCode
  const email = fromInvitation ? invitedEmail : manualEmail
  const checkingInvitation = fromInvitation && !invitedEmail && !invitationError

  useEffect(() => {
    if (invitationCode === null) return
    let active = true
    lookupWorkspaceInvitation(invitationCode).then(
      (invitation) => {
        if (active) setInvitedEmail(invitation.email)
      },
      (error) => {
        if (active) {
          setInvitationError(error instanceof ApiError ? error.message : 'Cannot check the invitation. Try again later.')
        }
      },
    )
    return () => {
      active = false
    }
  }, [invitationCode])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'loading' || (fromInvitation && !invitedEmail)) return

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
    <AuthLayout>
      <h1>Create your account</h1>
      <p className="subtitle">
        {fromInvitation ? 'Enter your name and choose a password to join.' : 'Enter your invitation code and details to join.'}
      </p>
      {checkingInvitation && <p className="muted" role="status">Checking invitation…</p>}
      {invitationError && <p className="form-error" role="alert">{invitationError}</p>}
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <Field
          label="Invitation code"
          autoComplete="off"
          value={code}
          error={fieldErrors.code}
          disabled={status === 'loading'}
          onChange={fromInvitation ? undefined : (value) => {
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
          onChange={fromInvitation ? undefined : (value) => {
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

        <button type="submit" disabled={status === 'loading' || (fromInvitation && !invitedEmail)}>
          {status === 'loading' ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="switch">
        Already have an account?{' '}
        <button type="button" className="link-button" onClick={onGoToLogin}>
          Sign in
        </button>
      </p>
    </AuthLayout>
  )
}
