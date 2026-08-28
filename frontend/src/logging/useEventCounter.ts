const counters = new Map<string, number>()

export function incrementEventCounter(eventName: string): number {
  const next = (counters.get(eventName) ?? 0) + 1
  counters.set(eventName, next)
  return next
}

export function getEventCount(eventName: string): number {
  return counters.get(eventName) ?? 0
}

export function resetEventCounters(): void {
  counters.clear()
}
