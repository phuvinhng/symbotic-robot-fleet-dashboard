import {
  HARD_LIMIT_BYTES,
  SAFE_LIMIT_BYTES,
  serializedUtf8ByteLength,
  type LogBatchPayload,
  type LogEvent,
} from '@/logging/log.types'

export function buildBatchPayload(sessionId: string, batchEvents: LogEvent[]): LogBatchPayload {
  return {
    sessionId,
    sentAt: new Date().toISOString(),
    events: batchEvents,
  }
}

function batchFits(sessionId: string, batchEvents: LogEvent[], limitBytes: number): boolean {
  return serializedUtf8ByteLength(buildBatchPayload(sessionId, batchEvents)) <= limitBytes
}

export function shrinkEventToFit(
  event: LogEvent,
  sessionId: string,
  safeLimitBytes = SAFE_LIMIT_BYTES
): LogEvent | null {
  let candidate: LogEvent = { ...event, metadata: undefined }
  if (batchFits(sessionId, [candidate], safeLimitBytes)) {
    return candidate
  }

  candidate = {
    event: event.event,
    count: event.count,
    timestamp: event.timestamp,
    ...(event.robotId ? { robotId: event.robotId } : {}),
  }
  if (batchFits(sessionId, [candidate], safeLimitBytes)) {
    return candidate
  }

  if (serializedUtf8ByteLength(buildBatchPayload(sessionId, [candidate])) > HARD_LIMIT_BYTES) {
    return null
  }

  return null
}

export function splitIntoBatches(
  events: LogEvent[],
  sessionId: string,
  safeLimitBytes = SAFE_LIMIT_BYTES
): LogBatchPayload[] {
  if (events.length === 0) {
    return []
  }

  const batches: LogBatchPayload[] = []
  let current: LogEvent[] = []

  for (const event of events) {
    const candidateEvents = [...current, event]
    if (batchFits(sessionId, candidateEvents, safeLimitBytes)) {
      current = candidateEvents
      continue
    }

    if (current.length > 0) {
      batches.push(buildBatchPayload(sessionId, current))
      current = []
    }

    const shrunk = shrinkEventToFit(event, sessionId, safeLimitBytes)
    if (shrunk) {
      batches.push(buildBatchPayload(sessionId, [shrunk]))
    } else {
      console.warn('[logs] oversized event dropped', { event: event.event })
    }
  }

  if (current.length > 0) {
    batches.push(buildBatchPayload(sessionId, current))
  }

  return batches
}

export function assertBatchWithinHardLimit(payload: LogBatchPayload): void {
  const bytes = serializedUtf8ByteLength(payload)
  if (bytes > HARD_LIMIT_BYTES) {
    throw new Error(`Batch ${bytes} bytes exceeds hard limit ${HARD_LIMIT_BYTES}`)
  }
}
