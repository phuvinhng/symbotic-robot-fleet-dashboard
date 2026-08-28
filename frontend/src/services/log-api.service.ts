import { assertBatchWithinHardLimit } from '@/logging/log-batcher'
import type { LogBatchPayload } from '@/logging/log.types'

export class LogApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'LogApiError'
    this.status = status
  }
}

export async function postLogBatch(payload: LogBatchPayload): Promise<void> {
  assertBatchWithinHardLimit(payload)

  const response = await fetch('/api/logs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string }
    throw new LogApiError(body.error || 'Failed to post log batch', response.status)
  }
}
