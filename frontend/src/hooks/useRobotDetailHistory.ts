'use client'

import { useEffect, useRef, useState } from 'react'
import { useRobotHistory } from '@/hooks/useRobotHistory'
import { useRobotSocket } from '@/hooks/useRobotSocket'
import { mergeTelemetryHistory } from '@/lib/telemetry-history'
import { trackEventThrottled } from '@/logging/log.service'
import type { Robot, TelemetryPoint } from '@/types/robot'

function robotToTelemetryPoint(robot: Robot): TelemetryPoint {
  return {
    robotId: robot.robotId,
    batteryPercentage: robot.batteryPercentage,
    wifiSignalStrength: robot.wifiSignalStrength,
    isCharging: robot.isCharging,
    temperature: robot.temperature,
    memoryUsage: robot.memoryUsage,
    timestamp: robot.timestamp,
  }
}

export function useRobotDetailHistory(robotId: string, hours = 6) {
  const { points: historyPoints, loading, error, refetch } = useRobotHistory(robotId, hours)
  const { robots, isConnected } = useRobotSocket()
  const [points, setMergedPoints] = useState<TelemetryPoint[]>([])
  const seededRef = useRef(false)

  const liveRobot = robots[robotId]

  useEffect(() => {
    if (!loading && !error) {
      setMergedPoints(historyPoints)
      seededRef.current = true
    }
  }, [historyPoints, loading, error])

  useEffect(() => {
    if (!liveRobot || Number.isNaN(liveRobot.batteryPercentage)) {
      return
    }

    const incoming = robotToTelemetryPoint(liveRobot)

    setMergedPoints((prev) => {
      const base = seededRef.current ? prev : historyPoints
      return mergeTelemetryHistory(base, incoming, { robotId, hours })
    })
    trackEventThrottled('websocket_detail_update', { robotId })
  }, [liveRobot?.timestamp, robotId, hours, historyPoints, liveRobot])

  return {
    points,
    loading,
    error,
    refetch,
    isSocketConnected: isConnected,
    status: liveRobot?.status,
    lastSeen: liveRobot?.lastSeen,
  }
}
