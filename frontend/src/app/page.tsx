'use client'

import { useState } from 'react'
import { Badge, Button, Input, Layout, Space, Typography } from 'antd'
import { ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import { useRobotSocket } from '@/hooks/useRobotSocket'
import { useRobotAlerts } from '@/hooks/useRobotAlerts'
import { RobotList } from '@/components/RobotList'
import { trackEvent } from '@/logging/log.service'

const { Header, Content } = Layout
const { Title, Text } = Typography

export default function Dashboard() {
  const { robots, isConnected, reconnect } = useRobotSocket()
  useRobotAlerts(robots)
  const [searchQuery, setSearchQuery] = useState('')

  const robotCount = Object.keys(robots).length

  function handleSearchChange(value: string) {
    setSearchQuery(value)
    trackEvent('input_change', {
      metadata: { field: 'robot_search', queryLength: value.length },
    })
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ background: '#001529', padding: '0 24px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            height: '100%',
          }}
        >
          <Title level={3} style={{ color: 'white', margin: 0 }}>
            Robot Fleet Dashboard
          </Title>
          <Space size="middle">
            <Text style={{ color: 'rgba(255,255,255,0.85)' }}>
              {robotCount} robot{robotCount === 1 ? '' : 's'}
            </Text>
            <Badge
              status={isConnected ? 'success' : 'error'}
              text={
                <span style={{ color: 'rgba(255,255,255,0.85)' }}>
                  {isConnected ? 'WS connected' : 'WS disconnected'}
                </span>
              }
            />
            <Button
              size="small"
              icon={<ReloadOutlined />}
              onClick={() => {
                trackEvent('reconnect_click')
                reconnect()
              }}
            >
              Reconnect
            </Button>
          </Space>
        </div>
      </Header>

      <Content style={{ padding: '24px', background: '#f5f5f5' }}>
        <Input
          allowClear
          placeholder="Search robots by ID"
          prefix={<SearchOutlined />}
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          style={{ maxWidth: 360, marginBottom: 16 }}
          aria-label="Search robots by ID"
        />
        <RobotList robots={robots} searchQuery={searchQuery} />
      </Content>
    </Layout>
  )
}
