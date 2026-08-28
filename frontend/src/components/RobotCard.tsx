'use client'

import Link from 'next/link'
import { Card, Col, Progress, Row, Typography } from 'antd'
import {
  ThunderboltOutlined,
  WifiOutlined,
  FireOutlined,
  CloudServerOutlined,
} from '@ant-design/icons'
import type { Robot } from '@/types/robot'
import { RobotStatus } from '@/components/RobotStatus'
import { trackEvent } from '@/logging/log.service'

const { Text, Title } = Typography

interface RobotCardProps {
  robot: Robot
}

function formatMetric(value: number, suffix = ''): string {
  if (Number.isNaN(value)) return '—'
  return `${Number.isInteger(value) ? value : value.toFixed(1)}${suffix}`
}

export function RobotCard({ robot }: RobotCardProps) {
  const hasTelemetry = !Number.isNaN(robot.batteryPercentage)

  return (
    <Link
      href={`/robots/${robot.robotId}`}
      style={{ color: 'inherit', display: 'block' }}
      onClick={() => trackEvent('robot_row_click', { robotId: robot.robotId })}
    >
      <Card
        className="robot-card"
        hoverable
        title={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={5} style={{ margin: 0 }}>
            Robot {robot.robotId}
          </Title>
          <RobotStatus status={robot.status} />
        </div>
      }
    >
      <Row gutter={[12, 16]}>
        <Col span={24}>
          <Text type="secondary">Battery</Text>
          {hasTelemetry ? (
            <Progress
              percent={Math.round(robot.batteryPercentage)}
              status={
                robot.batteryPercentage < 20 && !robot.isCharging
                  ? 'exception'
                  : robot.isCharging
                    ? 'active'
                    : 'normal'
              }
              format={(p) => `${p}%${robot.isCharging ? ' ⚡' : ''}`}
            />
          ) : (
            <div>—</div>
          )}
        </Col>

        <Col span={12}>
          <Text type="secondary">
            <WifiOutlined /> WiFi
          </Text>
          <div>{formatMetric(robot.wifiSignalStrength, ' dBm')}</div>
        </Col>

        <Col span={12}>
          <Text type="secondary">
            <ThunderboltOutlined /> Charging
          </Text>
          <div>{hasTelemetry ? (robot.isCharging ? 'Yes' : 'No') : '—'}</div>
        </Col>

        <Col span={12}>
          <Text type="secondary">
            <FireOutlined /> Temp
          </Text>
          <div>{formatMetric(robot.temperature, ' °C')}</div>
        </Col>

        <Col span={12}>
          <Text type="secondary">
            <CloudServerOutlined /> Memory
          </Text>
          <div>{formatMetric(robot.memoryUsage, '%')}</div>
        </Col>

        <Col span={24}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Last seen: {robot.lastSeen || robot.timestamp || '—'}
          </Text>
        </Col>
      </Row>
    </Card>
    </Link>
  )
}
