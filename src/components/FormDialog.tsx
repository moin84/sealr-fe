import { useId, type FormEvent, type ReactNode, type RefObject } from 'react'

type FormDialogProps = {
  dialog: RefObject<HTMLDialogElement | null>
  title: string
  busy: boolean
  submitLabel?: string
  submitDisabled?: boolean
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose?: (dialog: HTMLDialogElement) => void
  onChange?: () => void
  children: ReactNode
}

export function FormDialog({
  dialog, title, busy, submitLabel, submitDisabled, onSubmit, onClose, onChange, children,
}: FormDialogProps) {
  const titleId = useId()
  const close = () => dialog.current?.close()

  return (
    <dialog
      className="form-dialog"
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={event => { if (busy) event.preventDefault() }}
      onClose={event => onClose?.(event.currentTarget)}
    >
      <form onSubmit={onSubmit} onChange={onChange}>
        <div className="dialog-heading">
          <h2 id={titleId}>{title}</h2>
          <button type="button" aria-label="Close" disabled={busy} onClick={close}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {children}
        <div className="dialog-actions">
          <button type="button" className="button-secondary" disabled={busy} onClick={close}>
            {submitLabel ? 'Cancel' : 'Done'}
          </button>
          {submitLabel && <button type="submit" disabled={busy || submitDisabled}>{submitLabel}</button>}
        </div>
      </form>
    </dialog>
  )
}
