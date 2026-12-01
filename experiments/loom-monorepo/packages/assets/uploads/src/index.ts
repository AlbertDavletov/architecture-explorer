import { writeFile } from '@loom/files'
import { preparePreview } from '@loom/processing'

export function upload(id: string, contents: string) {
  writeFile(`original/${id}`, contents)
  return preparePreview(id)
}
