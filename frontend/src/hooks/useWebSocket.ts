'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

interface UseWebSocketOptions {
  onMessage?: (data: string) => void
}

interface UseWebSocketReturn {
  isConnected: boolean
  sendMessage: (message: string) => void
  reconnect: () => void
}

export function useWebSocket(
  url: string,
  options: UseWebSocketOptions = {}
): UseWebSocketReturn {
  const [isConnected, setIsConnected] = useState(false)
  const ws = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout>>()
  const intentionalCloseRef = useRef(false)
  const onMessageRef = useRef(options.onMessage)

  onMessageRef.current = options.onMessage

  const clearReconnectTimer = () => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
      reconnectTimeoutRef.current = undefined
    }
  }

  const connect = useCallback(() => {
    clearReconnectTimer()

    if (ws.current) {
      intentionalCloseRef.current = true
      const previous = ws.current
      ws.current = null
      previous.close()
    }

    intentionalCloseRef.current = false

    try {
      const socket = new WebSocket(url)
      ws.current = socket

      socket.onopen = () => {
        if (ws.current !== socket) return
        console.log('✅ WebSocket connected to:', url)
        setIsConnected(true)
        clearReconnectTimer()
      }

      socket.onmessage = (event) => {
        if (ws.current !== socket) return
        // Invoke synchronously so React batching cannot drop frames
        onMessageRef.current?.(String(event.data))
      }

      socket.onclose = () => {
        if (ws.current !== socket && ws.current !== null) return
        setIsConnected(false)

        if (intentionalCloseRef.current) return

        reconnectTimeoutRef.current = setTimeout(() => {
          console.log('🔄 Attempting to reconnect...')
          connect()
        }, 3000)
      }

      socket.onerror = () => {
        if (ws.current !== socket) return
        setIsConnected(false)
      }
    } catch (error) {
      console.error('Failed to connect WebSocket:', error)
      setIsConnected(false)
    }
  }, [url])

  const sendMessage = (message: string) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(message)
    } else {
      console.warn('WebSocket is not connected')
    }
  }

  const reconnect = () => {
    intentionalCloseRef.current = true
    clearReconnectTimer()
    if (ws.current) {
      const previous = ws.current
      ws.current = null
      previous.close()
    }
    connect()
  }

  useEffect(() => {
    connect()

    return () => {
      intentionalCloseRef.current = true
      clearReconnectTimer()
      if (ws.current) {
        const previous = ws.current
        ws.current = null
        previous.close()
      }
    }
  }, [connect])

  return {
    isConnected,
    sendMessage,
    reconnect,
  }
}
