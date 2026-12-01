import { editText } from '@loom/authoring'

export function enterText(...args: Parameters<typeof editText>) {
  return editText(...args)
}

export function savedStatus(receipt: string) {
  return `Saved · ${receipt}`
}
