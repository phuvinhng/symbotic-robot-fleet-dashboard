'use client'

import { useEffect, useRef } from 'react'
import { App } from 'antd'
import type { Robot } from '@/types/robot'
import {
  evaluateBatteryAlerts,
  type RobotAlertState,
} from '@/lib/evaluate-battery-alerts'
import { trackEvent } from '@/logging/log.service'

export function useRobotAlerts(robots: Record<string, Robot>) {
  const { notification } = App.useApp()
  const alertStateRef = useRef<Record<string, RobotAlertState>>({})

  useEffect(() => {
    const nowMs = Date.now()

    for (const robot of Object.values(robots)) {
      if (Number.isNaN(robot.batteryPercentage)) continue

      const prev = alertStateRef.current[robot.robotId]
      const { nextState, events } = evaluateBatteryAlerts(
        prev,
        {
          robotId: robot.robotId,
          batteryPercentage: robot.batteryPercentage,
          isCharging: robot.isCharging,
        },
        nowMs
      )

      alertStateRef.current[robot.robotId] = nextState

      for (const event of events) {
        if (event.type === 'low_battery') {
          trackEvent('alert_displayed', {
            robotId: event.robotId,
            metadata: { level: 'warning', type: event.type },
          })
          notification.warning({
            key: `low-${event.robotId}`,
            message: 'Low Battery',
            description: event.message,
            placement: 'topRight',
            duration: 6,
          })
        } else if (event.type === 'critical_battery') {
          trackEvent('alert_displayed', {
            robotId: event.robotId,
            metadata: { level: 'critical', type: event.type },
          })
          notification.error({
            key: `crit-${event.robotId}`,
            message: 'Critical Battery',
            description: event.message,
            placement: 'topRight',
            duration: 0,
          })
        }
      }
    }
  }, [robots, notification])
}
