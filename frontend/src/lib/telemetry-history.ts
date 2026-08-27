import type { TelemetryPoint } from '@/types/robot'

export function getTelemetryKey(point: TelemetryPoint): string {
  if (point._id) return point._id
  return `${point.robotId}:${new Date(point.timestamp).toISOString()}`
}

export function trimToRollingWindow(
  points: TelemetryPoint[],
  hours: number,
  nowMs = Date.now()
): TelemetryPoint[] {
  const cutoff = nowMs - hours * 60 * 60 * 1000
  return points.filter((point) => new Date(point.timestamp).getTime() >= cutoff)
}

export function mergeTelemetryHistory(
  prev: TelemetryPoint[],
  incoming: TelemetryPoint,
  opts: { robotId: string; hours: number; nowMs?: number }
): TelemetryPoint[] {
  if (incoming.robotId !== opts.robotId) {
    return prev
  }

  const map = new Map<string, TelemetryPoint>()
  for (const point of prev) {
    map.set(getTelemetryKey(point), point)
  }
  map.set(getTelemetryKey(incoming), incoming)

  const merged = Array.from(map.values()).sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  )

  return trimToRollingWindow(merged, opts.hours, opts.nowMs)
}
