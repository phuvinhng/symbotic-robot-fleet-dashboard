'use client'

import { useEffect, useMemo } from 'react'
import { useParams } from 'next/navigation'
import { Alert, Col, Layout, Result, Row, Spin } from 'antd'
import { MetricChart } from '@/components/MetricChart'
import { RobotDetailHeader } from '@/components/RobotDetailHeader'
import { useRobotDetailHistory } from '@/hooks/useRobotDetailHistory'
import { trackEvent } from '@/logging/log.service'

const { Content } = Layout
const HISTORY_HOURS = 6

function normalizeRobotId(value: string | string[] | undefined): string | null {
  if (!value) return null
  const id = Array.isArray(value) ? value[0] : value
  return id?.trim() ? id : null
}

export default function RobotDetailPage() {
  const params = useParams()
  const robotId = useMemo(() => normalizeRobotId(params.robotId), [params.robotId])

  const { points, loading, error, isSocketConnected, status, lastSeen } = useRobotDetailHistory(
    robotId ?? '',
    HISTORY_HOURS
  )

  useEffect(() => {
    if (robotId) {
      trackEvent('robot_detail_open', { robotId })
    }
  }, [robotId])

  if (!robotId) {
    return (
      <Layout style={{ minHeight: '100vh', background: '#f5f5f5' }}>
        <Content style={{ padding: 24 }}>
          <Result status="404" title="Robot not found" subTitle="Invalid robot id in URL." />
        </Content>
      </Layout>
    )
  }

  return (
    <Layout style={{ minHeight: '100vh', background: '#f5f5f5' }}>
      <Content style={{ padding: 24, maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        <RobotDetailHeader
          robotId={robotId}
          status={status}
          lastSeen={lastSeen}
          isSocketConnected={isSocketConnected}
        />

        {loading ? (
          <div style={{ textAlign: 'center', padding: 48 }}>
            <Spin size="large" tip="Loading 6-hour history...">
              <div style={{ minHeight: 120 }} />
            </Spin>
          </div>
        ) : null}

        {error ? (
          <Alert
            type="error"
            showIcon
            message="Failed to load history"
            description={error}
            style={{ marginBottom: 24 }}
          />
        ) : null}

        {!loading ? (
          <Row gutter={[16, 16]}>
            <Col xs={24} lg={12}>
              <MetricChart
                title="Battery"
                data={points}
                valueSelector={(point) => point.batteryPercentage}
                unit="%"
                yDomain={[0, 100]}
              />
            </Col>
            <Col xs={24} lg={12}>
              <MetricChart
                title="WiFi Signal"
                subtitle="Signal strength in dBm"
                data={points}
                valueSelector={(point) => point.wifiSignalStrength}
                unit=" dBm"
              />
            </Col>
            <Col xs={24} lg={12}>
              <MetricChart
                title="Temperature"
                data={points}
                valueSelector={(point) => point.temperature}
                unit="°C"
              />
            </Col>
            <Col xs={24} lg={12}>
              <MetricChart
                title="Memory Usage"
                data={points}
                valueSelector={(point) => point.memoryUsage}
                unit="%"
                yDomain={[0, 100]}
              />
            </Col>
            <Col xs={24}>
              <MetricChart
                title="Charging"
                data={points}
                valueSelector={(point) => (point.isCharging ? 1 : 0)}
                yDomain={[0, 1]}
                stepLine
                yTickFormatter={(value) => (value >= 1 ? 'Yes' : 'No')}
                formatValue={(value) => (value >= 1 ? 'Yes' : 'No')}
              />
            </Col>
          </Row>
        ) : null}
      </Content>
    </Layout>
  )
}
