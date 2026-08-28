export interface LogEvent {
  event: string
  count: number
  timestamp: string
  robotId?: string
  metadata?: Record<string, unknown>
}

export interface LogBatchPayload {
  sessionId: string
  sentAt: string
  events: LogEvent[]
}

export const HARD_LIMIT_BYTES = 64 * 1024
export const SAFE_LIMIT_BYTES = 60 * 1024

export function serializedUtf8ByteLength(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length
}
