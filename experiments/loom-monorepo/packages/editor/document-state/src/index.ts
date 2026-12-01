import type { DocumentModel } from '@loom/client-api'

export function snapshot(model: DocumentModel): DocumentModel {
  return { ...model, images: [...model.images] }
}

export function replaceText(model: DocumentModel, text: string) {
  return { ...snapshot(model), text }
}
