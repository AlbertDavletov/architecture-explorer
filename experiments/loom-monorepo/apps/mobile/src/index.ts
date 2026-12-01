import { requestDocument } from '@loom/client-api'

export async function readDocument(id: string) {
  return (await requestDocument(id)).text
}
