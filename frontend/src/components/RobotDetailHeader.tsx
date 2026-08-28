'use client'

import Link from 'next/link'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { Badge, Button, Space, Typography } from 'antd'
import { RobotStatus } from '@/components/RobotStatus'
import type { Robot } from '@/types/robot'
import { trackEvent } from '@/logging/log.service'

const { Title, Text } = Typography

interface RobotDetailHeaderProps {
  robotId: string
  status?: Robot['status']
  lastSeen?: string
  isSocketConnected: boolean
}

export function RobotDetailHeader({
  robotId,
  status,
  lastSeen,
  isSocketConnected,
}: RobotDetailHeaderProps) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 16,
        flexWrap: 'wrap',
        marginBottom: 24,
      }}
    >
      <Space direction="vertical" size={4}>
        <Link href="/" onClick={() => trackEvent('back_to_dashboard', { robotId })}>
          <Button type="link" icon={<ArrowLeftOutlined />} style={{ paddingLeft: 0 }}>
            Back to dashboard
          </Button>
        </Link>
        <Space align="center" size="middle">
          <Title level={3} style={{ margin: 0 }}>
            Robot {robotId}
          </Title>
          <RobotStatus status={status} />
        </Space>
        {lastSeen ? (
          <Text type="secondary">Last seen: {lastSeen}</Text>
        ) : null}
      </Space>

      <Badge
        status={isSocketConnected ? 'success' : 'error'}
        text={isSocketConnected ? 'WS connected' : 'WS disconnected'}
      />
    </div>
  )
}
