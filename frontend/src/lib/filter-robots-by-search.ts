import type { Robot } from '@/types/robot'

export function filterRobotsBySearch(robots: Robot[], query: string): Robot[] {
  const trimmed = query.trim().toLowerCase()
  if (!trimmed) {
    return robots
  }

  return robots.filter((robot) => robot.robotId.toLowerCase().includes(trimmed))
}
