export interface DocumentModel {
  id: string
  text: string
  images: string[]
}

async function read<T>(response: Response): Promise<T> {
  if (!response.ok) throw new Error(`Gateway returned ${response.status}`)
  return response.json()
}

export async function requestDocument(id: string) {
  return read<DocumentModel>(await fetch(`/documents/${encodeURIComponent(id)}`))
}

export async function requestSave(model: DocumentModel) {
  return read<string>(await fetch(`/documents/${encodeURIComponent(model.id)}`, {
    method: 'PUT',
    body: JSON.stringify(model),
  }))
}

export async function requestUpload(id: string, contents: string) {
  return read<string>(await fetch(`/images/${encodeURIComponent(id)}`, {
    method: 'POST',
    body: contents,
  }))
}
