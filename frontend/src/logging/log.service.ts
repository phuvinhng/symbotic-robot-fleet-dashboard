import { splitIntoBatches } from '@/logging/log-batcher'
import {
  appendLogEvent,
  drainAllLogEvents,
  prependLogEvents,
} from '@/logging/log-buffer'
import type { LogEvent } from '@/logging/log.types'
import { incrementEventCounter } from '@/logging/useEventCounter'
import { postLogBatch } from '@/services/log-api.service'

const DEFAULT_FLUSH_INTERVAL_MS = 30 * 60 * 1000
const WS_THROTTLE_MS = 5000

/** Override via `NEXT_PUBLIC_LOG_FLUSH_INTERVAL_MS` (milliseconds) for local E2E testing. */
export function resolveFlushIntervalMs(
  raw = process.env.NEXT_PUBLIC_LOG_FLUSH_INTERVAL_MS
): number {
  if (!raw?.trim()) {
    return DEFAULT_FLUSH_INTERVAL_MS
  }

  const parsed = Number(raw)
  if (!Number.isFinite(parsed) || parsed < 1000) {
    console.warn(
      '[logs] invalid NEXT_PUBLIC_LOG_FLUSH_INTERVAL_MS, using default 30 minutes'
    )
    return DEFAULT_FLUSH_INTERVAL_MS
  }

  return parsed
}

const SESSION_STORAGE_KEY = 'log_session_id'
const wsThrottleLast = new Map<string, number>()

let sessionId: string | null = null
let flushTimer: ReturnType<typeof setInterval> | null = null
let schedulerStarted = false
let flushing = false

function getOrCreateSessionId(): string {
  if (sessionId) {
    return sessionId
  }

  if (typeof window !== 'undefined') {
    try {
      const existing = sessionStorage.getItem(SESSION_STORAGE_KEY)
      if (existing) {
        sessionId = existing
        return existing
      }
      const id = crypto.randomUUID()
      sessionStorage.setItem(SESSION_STORAGE_KEY, id)
      sessionId = id
      return id
    } catch {
      // fall through
    }
  }

  sessionId = '00000000-0000-4000-8000-000000000000'
  return sessionId
}

export function initLogService(connectionId?: string): void {
  if (connectionId?.trim()) {
    sessionId = connectionId.trim()
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem(SESSION_STORAGE_KEY, sessionId)
      } catch {
        // ignore storage errors
      }
    }
  }
}

export interface TrackEventOptions {
  robotId?: string
  metadata?: Record<string, unknown>
}

export function trackEvent(eventName: string, options: TrackEventOptions = {}): void {
  const count = incrementEventCounter(eventName)
  const entry: LogEvent = {
    event: eventName,
    count,
    timestamp: new Date().toISOString(),
    ...(options.robotId ? { robotId: options.robotId } : {}),
    ...(options.metadata ? { metadata: options.metadata } : {}),
  }
  appendLogEvent(entry)
}

export function trackEventThrottled(
  eventName: string,
  options: TrackEventOptions = {},
  throttleMs = WS_THROTTLE_MS
): void {
  const now = Date.now()
  const last = wsThrottleLast.get(eventName) ?? 0
  if (now - last < throttleMs) {
    return
  }
  wsThrottleLast.set(eventName, now)
  trackEvent(eventName, options)
}

export async function flushLogs(): Promise<void> {
  if (flushing) {
    return
  }

  flushing = true
  try {
    const pending = drainAllLogEvents()
    if (pending.length === 0) {
      return
    }

    const batches = splitIntoBatches(pending, getOrCreateSessionId())
    const unsent: LogEvent[] = []

    for (const batch of batches) {
      try {
        await postLogBatch(batch)
      } catch (error) {
        console.warn('[logs] batch send failed, will retry', error)
        unsent.push(...batch.events)
      }
    }

    if (unsent.length > 0) {
      prependLogEvents(unsent)
    }
  } finally {
    flushing = false
  }
}

export function startFlushScheduler(): void {
  if (schedulerStarted || typeof window === 'undefined') {
    return
  }
  schedulerStarted = true
  getOrCreateSessionId()

  if (flushTimer) {
    return
  }

  flushTimer = setInterval(() => {
    void flushLogs()
  }, resolveFlushIntervalMs())
}

export function stopFlushSchedulerForTests(): void {
  if (flushTimer) {
    clearInterval(flushTimer)
    flushTimer = null
  }
  schedulerStarted = false
  sessionId = null
  wsThrottleLast.clear()
}
