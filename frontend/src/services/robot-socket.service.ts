import type { WebSocketMessage } from '@/types/robot'

export function parseWebSocketMessage(raw: string): WebSocketMessage | null {
  try {
    const parsed = JSON.parse(raw) as WebSocketMessage
    if (!parsed || typeof parsed !== 'object' || typeof parsed.type !== 'string') {
      return null
    }
    return parsed
  } catch {
    return null
  }
}
