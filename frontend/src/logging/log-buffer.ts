import type { LogEvent } from '@/logging/log.types'

const events: LogEvent[] = []

export function appendLogEvent(event: LogEvent): void {
  events.push(event)
}

export function drainAllLogEvents(): LogEvent[] {
  if (events.length === 0) {
    return []
  }
  const snapshot = events.splice(0, events.length)
  return snapshot
}

export function prependLogEvents(back: LogEvent[]): void {
  if (back.length === 0) return
  events.unshift(...back)
}

export function getLogBufferSize(): number {
  return events.length
}

export function clearLogBuffer(): void {
  events.length = 0
}
