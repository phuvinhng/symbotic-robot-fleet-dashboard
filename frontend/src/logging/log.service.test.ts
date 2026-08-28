import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearLogBuffer, drainAllLogEvents, getLogBufferSize } from '@/logging/log-buffer'
import { flushLogs, initLogService, resolveFlushIntervalMs, trackEvent } from '@/logging/log.service'
import { getEventCount, resetEventCounters } from '@/logging/useEventCounter'
import * as logApi from '@/services/log-api.service'

describe('log.service', () => {
  beforeEach(() => {
    clearLogBuffer()
    resetEventCounters()
    initLogService('test-session')
    vi.restoreAllMocks()
  })

  it('increments independent counters per event name', () => {
    trackEvent('robot_row_click')
    trackEvent('robot_row_click')
    trackEvent('reconnect_click')
    trackEvent('input_change', { metadata: { field: 'robot_search' } })

    expect(getEventCount('robot_row_click')).toBe(2)
    expect(getEventCount('reconnect_click')).toBe(1)
    expect(getEventCount('input_change')).toBe(1)
  })

  it('buffers tracked events with current count', () => {
    trackEvent('robot_row_click', { robotId: 'robot-001' })
    trackEvent('robot_row_click', { robotId: 'robot-001' })

    const events = drainAllLogEvents()
    expect(events).toHaveLength(2)
    expect(events[0].count).toBe(1)
    expect(events[1].count).toBe(2)
  })

  it('drains buffer on successful flush', async () => {
    trackEvent('robot_row_click')
    vi.spyOn(logApi, 'postLogBatch').mockResolvedValue()

    await flushLogs()

    expect(getLogBufferSize()).toBe(0)
    expect(logApi.postLogBatch).toHaveBeenCalled()
  })

  it('retains events when flush fails', async () => {
    trackEvent('robot_row_click')
    vi.spyOn(logApi, 'postLogBatch').mockRejectedValue(new Error('network'))

    await flushLogs()

    expect(getLogBufferSize()).toBe(1)
  })

  it('uses default flush interval when env is unset', () => {
    expect(resolveFlushIntervalMs(undefined)).toBe(30 * 60 * 1000)
  })

  it('parses NEXT_PUBLIC_LOG_FLUSH_INTERVAL_MS when valid', () => {
    expect(resolveFlushIntervalMs('10000')).toBe(10000)
  })

  it('falls back to default for invalid flush interval', () => {
    expect(resolveFlushIntervalMs('0')).toBe(30 * 60 * 1000)
    expect(resolveFlushIntervalMs('not-a-number')).toBe(30 * 60 * 1000)
  })
})
