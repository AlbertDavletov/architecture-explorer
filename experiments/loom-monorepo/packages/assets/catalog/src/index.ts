const previews = new Map<string, string>()

export function publish(id: string, preview: string) {
  previews.set(id, preview)
  return preview
}

export function lookup(id: string) {
  return previews.get(id)
}
