import { replaceText } from '@loom/document-state'
import { checkpoint } from '@loom/history'

export function editText(model: Parameters<typeof replaceText>[0], text: string) {
  return { model: replaceText(model, text), undo: checkpoint(model) }
}
