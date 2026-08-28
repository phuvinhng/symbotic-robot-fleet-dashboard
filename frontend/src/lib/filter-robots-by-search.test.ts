import { describe, expect, it } from 'vitest'
import { filterRobotsBySearch } from '@/lib/filter-robots-by-search'
import type { Robot } from '@/types/robot'

function makeRobot(robotId: string): Robot {
  return {
    robotId,
    batteryPercentage: 50,
    wifiSignalStrength: -50,
    isCharging: false,
    temperature: 40,
    memoryUsage: 50,
    timestamp: '2026-08-27T13:00:00.000Z',
  }
}

describe('filterRobotsBySearch', () => {
  const robots = [makeRobot('ROBOT_001'), makeRobot('ROBOT_002'), makeRobot('ALPHA_003')]

  it('returns all robots when query is empty', () => {
    expect(filterRobotsBySearch(robots, '')).toHaveLength(3)
    expect(filterRobotsBySearch(robots, '   ')).toHaveLength(3)
  })

  it('filters by robotId substring case-insensitively', () => {
    expect(filterRobotsBySearch(robots, 'robot')).toHaveLength(2)
    expect(filterRobotsBySearch(robots, '002')).toEqual([makeRobot('ROBOT_002')])
    expect(filterRobotsBySearch(robots, 'alpha')).toEqual([makeRobot('ALPHA_003')])
  })

  it('returns empty array when no match', () => {
    expect(filterRobotsBySearch(robots, 'zzz')).toEqual([])
  })
})
