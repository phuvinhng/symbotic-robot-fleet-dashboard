'use client'

import { useCallback, useEffect, useState } from 'react'
import LogController, { type LogSessionContext } from '@/utils/LogController'
import { initLogService, startFlushScheduler } from '@/logging/log.service'

type LogReader = () => { data: readonly string[]; isDevMode: boolean }

export function LoggingProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false)

  const handleExportLog = useCallback((_: LogReader, ctx: LogSessionContext) => {
    initLogService(ctx.connectionId)
  }, [])

  useEffect(() => {
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) {
      return
    }
    startFlushScheduler()
  }, [hydrated])

  return (
    <>
      {hydrated ? <LogController exportLog={handleExportLog} /> : null}
      {children}
    </>
  )
}
