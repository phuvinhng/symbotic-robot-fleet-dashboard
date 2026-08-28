'use client'

import { useCallback, useState } from 'react'
import { useWebSocket } from '@/hooks/useWebSocket'
import { parseWebSocketMessage } from '@/services/robot-socket.service'
import { trackEventThrottled } from '@/logging/log.service'
import type { Robot } from '@/types/robot'

const WS_URL = process.env.WEBSOCKET_URL || 'ws://localhost:8080/dashboard'

function createStubRobot(robotId: string, status: Robot['status']): Robot {
  return {
    robotId,
    batteryPercentage: Number.NaN,
    wifiSignalStrength: Number.NaN,
    isCharging: false,
    temperature: Number.NaN,
    memoryUsage: Number.NaN,
    timestamp: new Date().toISOString(),
    lastSeen: new Date().toISOString(),
    status,
  }
}

export function useRobotSocket() {
  const [robots, setRobots] = useState<Record<string, Robot>>({})

  const handleMessage = useCallback((raw: string) => {
    const message = parseWebSocketMessage(raw)
    if (!message) return

    const nowIso = new Date().toISOString()

    switch (message.type) {
      case 'robot_update': {
        if (!message.robotId || !message.data) return
        const robotId = message.robotId
        setRobots((prev) => ({
          ...prev,
          [robotId]: {
            ...message.data!,
            robotId,
            status: 'online',
            lastSeen: nowIso,
          },
        }))
        trackEventThrottled('websocket_dashboard_update', {
          robotId,
          metadata: { type: 'robot_update' },
        })
        break
      }
      case 'robot_connected': {
        if (!message.robotId) return
        const robotId = message.robotId
        setRobots((prev) => {
          const existing = prev[robotId]
          if (existing) {
            return {
              ...prev,
              [robotId]: { ...existing, status: 'online', lastSeen: nowIso },
            }
          }
          return {
            ...prev,
            [robotId]: createStubRobot(robotId, 'online'),
          }
        })
        break
      }
      case 'robot_disconnected': {
        if (!message.robotId) return
        const robotId = message.robotId
        setRobots((prev) => {
          const existing = prev[robotId]
          if (existing) {
            return {
              ...prev,
              [robotId]: { ...existing, status: 'offline', lastSeen: nowIso },
            }
          }
          return {
            ...prev,
            [robotId]: createStubRobot(robotId, 'offline'),
          }
        })
        break
      }
      default:
        break
    }
  }, [])

  const { isConnected, reconnect } = useWebSocket(WS_URL, {
    onMessage: handleMessage,
  })

  return { robots, isConnected, reconnect }
}
