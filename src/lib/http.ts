// Shared HTTP helpers. Reads the backend error format: { error, message }.
export class ApiError extends Error {
  status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, init)
  } catch {
    throw new ApiError('Cannot reach the server. Try again later.')
  }

  if (!response.ok) {
    let message = 'Something went wrong. Try again later.'
    try {
      const data = (await response.json()) as { message?: unknown }
      if (typeof data.message === 'string' && data.message !== '') {
        message = data.message
      }
    } catch {
      // Body is not JSON. Keep the default message.
    }
    throw new ApiError(message, response.status)
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

// Concurrent readers (including Strict Mode effect replays) share only pending GETs.
// A write can change the session or resource, so subsequent reads must start fresh.
const pendingReads = new Map<string, Promise<unknown>>()

export function getJson<T>(path: string): Promise<T> {
  const pending = pendingReads.get(path)
  if (pending) return pending as Promise<T>

  const read = request<T>(path).finally(() => {
    if (pendingReads.get(path) === read) pendingReads.delete(path)
  })
  pendingReads.set(path, read)
  return read
}

export function getPrivateJson<T>(path: string, signal: AbortSignal): Promise<T> {
  return request<T>(path, { cache: 'no-store', signal })
}

function writeJson<T>(method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<T> {
  pendingReads.clear()
  return request<T>(path, {
    method,
    ...(body === undefined ? {} : {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  }).finally(() => pendingReads.clear())
}

export function postJson<T>(path: string, body: unknown): Promise<T> {
  return writeJson<T>('POST', path, body)
}

export function patchJson<T>(path: string, body: unknown): Promise<T> {
  return writeJson<T>('PATCH', path, body)
}

export function putJson<T>(path: string, body: unknown): Promise<T> {
  return writeJson<T>('PUT', path, body)
}

export function deleteResource(path: string): Promise<void> {
  return writeJson<void>('DELETE', path)
}
