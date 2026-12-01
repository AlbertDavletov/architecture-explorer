import { requestDocument, requestSave, requestUpload } from '@loom/client-api'
import { snapshot } from '@loom/document-state'
import { enterText, savedStatus } from '@loom/interface'
import { render } from '@loom/scene-graph'

export async function openDocument(id: string) {
  const model = snapshot(await requestDocument(id))
  return { model, preview: render(model) }
}

export async function saveChanges(model: Parameters<typeof enterText>[0], text: string) {
  const edit = enterText(model, text)
  const status = savedStatus(await requestSave(edit.model))
  return { ...edit, status }
}

export async function uploadImage(id: string, contents: string) {
  return requestUpload(id, contents)
}
