import { open, save } from '@loom/document-service'
import { upload } from '@loom/uploads'

export async function handle(request: Request): Promise<Response> {
  const match = /^\/(documents|images)\/([^/]+)$/.exec(new URL(request.url).pathname)
  if (match) {
    const [, resource, key] = match
    const id = decodeURIComponent(key)
    if (resource === 'documents' && request.method === 'GET') {
      const model = open(id)
      if (model) return Response.json(model)
    }
    if (resource === 'documents' && request.method === 'PUT') {
      const model = await request.json()
      if (model?.id !== id || typeof model.text !== 'string' ||
          !Array.isArray(model.images) || !model.images.every((image: unknown) => typeof image === 'string')) {
        return new Response(null, { status: 400 })
      }
      return Response.json(save(model))
    }
    if (resource === 'images' && request.method === 'POST') {
      return Response.json(upload(id, await request.text()))
    }
  }
  return new Response(null, { status: 404 })
}
