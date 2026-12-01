import { requestDocument } from '@loom/client-api'

export async function openWorkspace(id: string) {
  return { document: await requestDocument(id) }
}
