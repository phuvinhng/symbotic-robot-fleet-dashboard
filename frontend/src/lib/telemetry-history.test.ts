import { describe, it, expect } from 'vitest'
import {
  getTelemetryKey,
  mergeTelemetryHistory,
  trimToRollingWindow,
} from './telemetry-history'
import type { TelemetryPoint } from '@/types/robot'

const point = (
  overrides: Partial<TelemetryPoint> & Pick<TelemetryPoint, 'robotId' | 'timestamp'>
): TelemetryPoint => ({
  batteryPercentage: 80,
  wifiSignalStrength: -50,
  isCharging: false,
  temperature: 40,
  memoryUsage: 55,
  ...overrides,
})

describe('getTelemetryKey', () => {
  it('uses _id when present', () => {
    const key = getTelemetryKey(
      point({ _id: 'mongo-1', robotId: '00001', timestamp: '2026-01-01T00:00:00.000Z' })
    )
    expect(key).toBe('mongo-1')
  })

  it('falls back to robotId and timestamp', () => {
    const key = getTelemetryKey(
      point({ robotId: '00001', timestamp: '2026-01-01T00:00:00.000Z' })
    )
    expect(key).toBe('00001:2026-01-01T00:00:00.000Z')
  })
})

describe('trimToRollingWindow', () => {
  it('removes points older than the window', () => {
    const nowMs = new Date('2026-08-27T12:00:00.000Z').getTime()
    const points = [
      point({ robotId: '00001', timestamp: '2026-08-27T05:59:59.000Z' }),
      point({ robotId: '00001', timestamp: '2026-08-27T06:00:00.000Z' }),
      point({ robotId: '00001', timestamp: '2026-08-27T11:00:00.000Z' }),
    ]

    const trimmed = trimToRollingWindow(points, 6, nowMs)
    expect(trimmed).toHaveLength(2)
    expect(trimmed[0].timestamp).toBe('2026-08-27T06:00:00.000Z')
  })
})

describe('mergeTelemetryHistory', () => {
  const opts = { robotId: '00001', hours: 6, nowMs: new Date('2026-08-27T12:00:00.000Z').getTime() }

  it('appends telemetry for the current robot', () => {
    const prev = [point({ robotId: '00001', timestamp: '2026-08-27T11:00:00.000Z' })]
    const incoming = point({ robotId: '00001', timestamp: '2026-08-27T11:30:00.000Z', batteryPercentage: 70 })

    const merged = mergeTelemetryHistory(prev, incoming, opts)
    expect(merged).toHaveLength(2)
    expect(merged[1].batteryPercentage).toBe(70)
  })

  it('ignores telemetry for another robot', () => {
    const prev = [point({ robotId: '00001', timestamp: '2026-08-27T11:00:00.000Z' })]
    const incoming = point({ robotId: '00002', timestamp: '2026-08-27T11:30:00.000Z' })

    const merged = mergeTelemetryHistory(prev, incoming, opts)
    expect(merged).toHaveLength(1)
    expect(merged[0].robotId).toBe('00001')
  })

  it('dedupes REST and WebSocket overlap by composite key', () => {
    const prev = [point({ robotId: '00001', timestamp: '2026-08-27T11:00:00.000Z', batteryPercentage: 80 })]
    const incoming = point({ robotId: '00001', timestamp: '2026-08-27T11:00:00.000Z', batteryPercentage: 75 })

    const merged = mergeTelemetryHistory(prev, incoming, opts)
    expect(merged).toHaveLength(1)
    expect(merged[0].batteryPercentage).toBe(75)
  })

  it('dedupes by mongo _id', () => {
    const prev = [
      point({
        _id: 'abc',
        robotId: '00001',
        timestamp: '2026-08-27T11:00:00.000Z',
        batteryPercentage: 80,
      }),
    ]
    const incoming = point({
      _id: 'abc',
      robotId: '00001',
      timestamp: '2026-08-27T11:00:00.000Z',
      batteryPercentage: 60,
    })

    const merged = mergeTelemetryHistory(prev, incoming, opts)
    expect(merged).toHaveLength(1)
    expect(merged[0].batteryPercentage).toBe(60)
  })
})
