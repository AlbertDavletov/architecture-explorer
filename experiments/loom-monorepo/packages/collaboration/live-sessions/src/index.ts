const sessions = new Map<string, number>()

export function announceRevision(id: string, version: number) {
  sessions.set(id, version)
}

export function latestRevision(id: string) {
  return sessions.get(id)
}
