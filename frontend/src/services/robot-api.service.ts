import type { HistoryResponse } from '@/types/robot'

export class RobotApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'RobotApiError'
    this.status = status
  }
}

export async function fetchRobotHistory(
  robotId: string,
  hours = 6,
  signal?: AbortSignal
): Promise<HistoryResponse> {
  const response = await fetch(
    `/api/robots/${encodeURIComponent(robotId)}/history?hours=${hours}`,
    { signal }
  )

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string }
    throw new RobotApiError(body.error || 'Failed to load robot history', response.status)
  }

  return response.json() as Promise<HistoryResponse>
}
