'use client'

import { Card, Empty, Typography } from 'antd'
import dayjs from 'dayjs'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TelemetryPoint } from '@/types/robot'

const { Title, Text } = Typography

export interface MetricChartProps {
  title: string
  subtitle?: string
  data: TelemetryPoint[]
  valueSelector: (point: TelemetryPoint) => number
  unit?: string
  yDomain?: [number, number] | 'auto'
  formatValue?: (value: number) => string
  stepLine?: boolean
  yTickFormatter?: (value: number) => string
}

export function MetricChart({
  title,
  subtitle,
  data,
  valueSelector,
  unit = '',
  yDomain = 'auto',
  formatValue,
  stepLine = false,
  yTickFormatter,
}: MetricChartProps) {
  const chartData = data.map((point) => ({
    time: new Date(point.timestamp).getTime(),
    label: dayjs(point.timestamp).format('HH:mm'),
    value: valueSelector(point),
  }))

  const format = formatValue ?? ((value: number) => `${value}${unit}`)

  return (
    <Card>
      <Title level={5} style={{ marginTop: 0 }}>
        {title}
      </Title>
      {subtitle ? (
        <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
          {subtitle}
        </Text>
      ) : null}

      {chartData.length === 0 ? (
        <Empty description="No data in the last 6 hours" image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        <div style={{ width: '100%', height: 260 }}>
          <ResponsiveContainer>
            <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" minTickGap={24} />
              <YAxis
                domain={yDomain === 'auto' ? ['auto', 'auto'] : yDomain}
                tickFormatter={yTickFormatter}
              />
              <Tooltip
                formatter={(value: number) => format(value)}
                labelFormatter={(_, payload) => {
                  const row = payload?.[0]?.payload as { time?: number } | undefined
                  return row?.time ? dayjs(row.time).format('YYYY-MM-DD HH:mm:ss') : ''
                }}
              />
              <Line
                type={stepLine ? 'stepAfter' : 'monotone'}
                dataKey="value"
                stroke="#1890ff"
                dot={false}
                strokeWidth={2}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  )
}
