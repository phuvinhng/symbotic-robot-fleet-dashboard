import { describe, expect, it } from 'vitest'
import {
  assertBatchWithinHardLimit,
  buildBatchPayload,
  shrinkEventToFit,
  splitIntoBatches,
} from '@/logging/log-batcher'
import {
  HARD_LIMIT_BYTES,
  SAFE_LIMIT_BYTES,
  serializedUtf8ByteLength,
  type LogEvent,
} from '@/logging/log.types'

function makeEvent(index: number, metadata?: Record<string, unknown>): LogEvent {
  return {
    event: `event_${index}`,
    count: index + 1,
    timestamp: '2026-08-27T13:00:00.000Z',
    metadata,
  }
}

describe('log-batcher', () => {
  it('returns empty array for no events', () => {
    expect(splitIntoBatches([], 'session-1')).toEqual([])
  })

  it('packs small events into a single batch under safe limit', () => {
    const events = Array.from({ length: 10 }, (_, i) => makeEvent(i))
    const batches = splitIntoBatches(events, 'session-1')

    expect(batches).toHaveLength(1)
    expect(batches[0].events).toHaveLength(10)
    expect(serializedUtf8ByteLength(batches[0])).toBeLessThanOrEqual(SAFE_LIMIT_BYTES)
    expect(serializedUtf8ByteLength(batches[0])).toBeLessThanOrEqual(HARD_LIMIT_BYTES)
  })

  it('splits large buffers into multiple valid batches', () => {
    const events = Array.from({ length: 1500 }, (_, i) =>
      makeEvent(i, { pad: 'x'.repeat(40) })
    )
    const batches = splitIntoBatches(events, 'session-1')

    expect(batches.length).toBeGreaterThan(1)
    for (const batch of batches) {
      expect(serializedUtf8ByteLength(batch)).toBeLessThanOrEqual(SAFE_LIMIT_BYTES)
      expect(serializedUtf8ByteLength(batch)).toBeLessThanOrEqual(HARD_LIMIT_BYTES)
    }
    expect(batches.reduce((sum, batch) => sum + batch.events.length, 0)).toBe(1500)
  })

  it('measures multibyte characters as utf-8 bytes', () => {
    const event = makeEvent(0, { note: '🔥'.repeat(20) })
    const batch = buildBatchPayload('session-1', [event])
    expect(serializedUtf8ByteLength(batch)).toBeGreaterThan(JSON.stringify(batch).length)
  })

  it('throws when batch exceeds hard limit', () => {
    const oversized = buildBatchPayload('session-1', [
      {
        event: 'x'.repeat(70_000),
        count: 1,
        timestamp: '2026-08-27T13:00:00.000Z',
      },
    ])

    expect(() => assertBatchWithinHardLimit(oversized)).toThrow(/exceeds hard limit/)
  })

  it('shrinks oversized single event metadata', () => {
    const event = makeEvent(0, { blob: 'x'.repeat(80_000) })
    const shrunk = shrinkEventToFit(event, 'session-1')

    expect(shrunk).not.toBeNull()
    expect(shrunk?.metadata).toBeUndefined()
    expect(serializedUtf8ByteLength(buildBatchPayload('session-1', [shrunk!]))).toBeLessThanOrEqual(
      SAFE_LIMIT_BYTES
    )
  })
})
