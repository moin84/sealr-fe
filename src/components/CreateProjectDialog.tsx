import { FormDialog } from './FormDialog'
import { useRef, useState, type FormEvent } from 'react'
import { createProject, projectStatuses } from '../features/projects/api'
import { ApiError } from '../lib/http'

export function CreateProjectDialog({ onCreated }: { onCreated: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const nameField = useRef<HTMLInputElement>(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (creating) return
    const fields = new FormData(event.currentTarget)
    const name = String(fields.get('name')).trim()
    if (!name) {
      setError('Enter a project name.')
      nameField.current?.focus()
      return
    }

    setCreating(true)
    setError('')
    try {
      await createProject(name, {
        description: String(fields.get('description')).trim(),
        status: String(fields.get('status')),
      })
      dialog.current?.close()
      onCreated()
    } catch (error) {
      setError(error instanceof ApiError ? error.message : 'Cannot create project. Try again later.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <>
      <button type="button" className="primary" aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal()
          nameField.current?.focus()
        }}>
        <span aria-hidden="true">+</span> Create project
      </button>
      <FormDialog
        dialog={dialog}
        title="Create project"
        busy={creating}
        submitLabel={creating ? 'Creating…' : 'Create project'}
        onSubmit={submit}
        onChange={() => setError('')}
        onClose={element => {
          element.querySelector('form')?.reset()
          setError('')
        }}
      >
        <label className="field">
          Project name
          <input ref={nameField} name="name" required maxLength={100} disabled={creating} placeholder="e.g. My project" />
        </label>
        <label className="field">
          Description (optional)
          <input name="description" maxLength={500} disabled={creating} placeholder="A short description" />
        </label>
        <label className="field">
          Status
          <select name="status" defaultValue="active" disabled={creating}>
            {projectStatuses.map(value => (
              <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>
            ))}
          </select>
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
      </FormDialog>
    </>
  )
}
