import { publish } from '@loom/catalog'
import { readFile, writeFile } from '@loom/files'

export function preparePreview(id: string) {
  const preview = `preview/${id}`
  writeFile(preview, readFile(`original/${id}`).slice(0, 8))
  return publish(id, preview)
}
