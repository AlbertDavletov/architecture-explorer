import { snapshot } from '@loom/document-state'

export function checkpoint(model: Parameters<typeof snapshot>[0]) {
  const previous = snapshot(model)
  return () => snapshot(previous)
}
