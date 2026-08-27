'use client'

import { Tag } from 'antd'
import type { Robot } from '@/types/robot'

interface RobotStatusProps {
  status?: Robot['status']
}

export function RobotStatus({ status = 'offline' }: RobotStatusProps) {
  const className =
    status === 'online'
      ? 'status-online'
      : status === 'warning'
        ? 'status-warning'
        : 'status-offline'

  const color =
    status === 'online' ? 'success' : status === 'warning' ? 'warning' : 'error'

  const label =
    status === 'online' ? 'Online' : status === 'warning' ? 'Warning' : 'Offline'

  return (
    <Tag color={color}>
      <span className={`status-indicator ${className}`} />
      {label}
    </Tag>
  )
}
