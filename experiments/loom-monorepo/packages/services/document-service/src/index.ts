import { load, store } from '@loom/documents'
import { announceRevision } from '@loom/live-sessions'
import { saveReceipt } from '@loom/notifications'

export function open(id: string) {
  return load(id)
}

export function save(model: Parameters<typeof store>[0]) {
  const version = store(model)
  announceRevision(model.id, version)
  return saveReceipt(model.id, version)
}
