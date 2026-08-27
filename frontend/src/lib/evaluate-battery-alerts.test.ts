import { describe, it, expect } from 'vitest'
import {
  CRITICAL_BATTERY_MS,
  evaluateBatteryAlerts,
  createInitialAlertState,
} from './evaluate-battery-alerts'

const robot = (overrides: Partial<{ robotId: string; batteryPercentage: number; isCharging: boolean }> = {}) => ({
  robotId: '00001',
  batteryPercentage: 19,
  isCharging: false,
  ...overrides,
})

describe('evaluateBatteryAlerts', () => {
  it('emits low battery once when battery < 20 and not charging', () => {
    const t0 = 1_000_000
    const first = evaluateBatteryAlerts(undefined, robot(), t0)
    expect(first.events).toHaveLength(1)
    expect(first.events[0].type).toBe('low_battery')
    expect(first.events[0].message).toBe('Robot 00001 is low battery!')
    expect(first.nextState.lowBatteryAlertSent).toBe(true)

    const second = evaluateBatteryAlerts(first.nextState, robot({ batteryPercentage: 18 }), t0 + 1000)
    expect(second.events).toHaveLength(0)
  })

  it('resets when battery recovers to >= 20', () => {
    const t0 = 1_000_000
    const low = evaluateBatteryAlerts(undefined, robot(), t0)
    const recovered = evaluateBatteryAlerts(
      low.nextState,
      robot({ batteryPercentage: 30 }),
      t0 + 2000
    )
    expect(recovered.nextState).toEqual(createInitialAlertState())
    expect(recovered.events).toHaveLength(0)

    const again = evaluateBatteryAlerts(
      recovered.nextState,
      robot({ batteryPercentage: 19 }),
      t0 + 3000
    )
    expect(again.events).toHaveLength(1)
    expect(again.events[0].type).toBe('low_battery')
  })

  it('resets when charging starts', () => {
    const t0 = 1_000_000
    const low = evaluateBatteryAlerts(undefined, robot({ batteryPercentage: 10 }), t0)
    const charging = evaluateBatteryAlerts(
      low.nextState,
      robot({ batteryPercentage: 10, isCharging: true }),
      t0 + 1000
    )
    expect(charging.nextState).toEqual(createInitialAlertState())
  })

  it('does not emit critical before 5 minutes', () => {
    const t0 = 1_000_000
    const low = evaluateBatteryAlerts(undefined, robot(), t0)
    const mid = evaluateBatteryAlerts(
      low.nextState,
      robot({ batteryPercentage: 15 }),
      t0 + CRITICAL_BATTERY_MS - 1
    )
    expect(mid.events).toHaveLength(0)
    expect(mid.nextState.criticalBatteryAlertSent).toBe(false)
  })

  it('emits critical once after 5 consecutive minutes', () => {
    const t0 = 1_000_000
    const low = evaluateBatteryAlerts(undefined, robot(), t0)
    const critical = evaluateBatteryAlerts(
      low.nextState,
      robot({ batteryPercentage: 15 }),
      t0 + CRITICAL_BATTERY_MS
    )
    expect(critical.events).toHaveLength(1)
    expect(critical.events[0].type).toBe('critical_battery')
    expect(critical.events[0].message).toBe('Robot 00001 will be shut down soon!')

    const again = evaluateBatteryAlerts(
      critical.nextState,
      robot({ batteryPercentage: 14 }),
      t0 + CRITICAL_BATTERY_MS + 60_000
    )
    expect(again.events).toHaveLength(0)
  })

  it('skips NaN battery (stub robot without telemetry)', () => {
    const result = evaluateBatteryAlerts(undefined, robot({ batteryPercentage: Number.NaN }), 1_000_000)
    expect(result.events).toHaveLength(0)
  })
})
