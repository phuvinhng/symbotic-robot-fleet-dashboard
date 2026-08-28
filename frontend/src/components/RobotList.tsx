'use client'

import { Col, Empty, Row } from 'antd'
import type { Robot } from '@/types/robot'
import { RobotCard } from '@/components/RobotCard'
import { filterRobotsBySearch } from '@/lib/filter-robots-by-search'

interface RobotListProps {
  robots: Record<string, Robot>
  searchQuery?: string
}

export function RobotList({ robots, searchQuery = '' }: RobotListProps) {
  const list = filterRobotsBySearch(
    Object.values(robots).sort((a, b) => a.robotId.localeCompare(b.robotId)),
    searchQuery
  )

  if (Object.keys(robots).length === 0) {
    return (
      <Empty
        description="No robots connected yet. Start the backend simulator to see live telemetry."
      />
    )
  }

  if (list.length === 0) {
    return <Empty description="No robots match your search." />
  }

  return (
    <Row gutter={[16, 16]}>
      {list.map((robot) => (
        <Col key={robot.robotId} xs={24} sm={12} lg={8} xl={6}>
          <RobotCard robot={robot} />
        </Col>
      ))}
    </Row>
  )
}
