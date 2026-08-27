'use client'

import { useCallback, useEffect, useState } from 'react'
import { fetchRobotHistory } from '@/services/robot-api.service'
import type { TelemetryPoint } from '@/types/robot'

export function useRobotHistory(robotId: string, hours = 6) {
  const [points, setPoints] = useState<TelemetryPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true)
      setError(null)

      try {
        const result = await fetchRobotHistory(robotId, hours, signal)
        setPoints(result.points)
      } catch (err) {
        if (signal?.aborted) return
        const message = err instanceof Error ? err.message : 'Failed to load history'
        setError(message)
        setPoints([])
      } finally {
        if (!signal?.aborted) {
          setLoading(false)
        }
      }
    },
    [robotId, hours]
  )

  useEffect(() => {
    if (!robotId) {
      setLoading(false)
      setPoints([])
      setError(null)
      return
    }

    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load, robotId])

  const refetch = useCallback(() => {
    void load()
  }, [load])

  return { points, loading, error, refetch, setPoints }
}
