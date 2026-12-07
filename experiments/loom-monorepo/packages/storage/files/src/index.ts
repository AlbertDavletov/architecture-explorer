const files = new Map<string, string>()

export function writeFile(key: string, contents: string) {
  files.set(key, contents)
}

export function readFile(key: string) {
  const file = files.get(key)
  if (file === undefined) throw new Error(`Missing file ${key}`)
  return file
}
