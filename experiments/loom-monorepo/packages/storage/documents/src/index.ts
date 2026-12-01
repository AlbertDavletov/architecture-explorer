interface RecordModel {
  id: string
  text: string
  images: string[]
}

const documents = new Map<string, { model: RecordModel, version: number }>([
  ['demo', { model: { id: 'demo', text: 'Loom', images: [] }, version: 1 }],
])

export function load(id: string) {
  return structuredClone(documents.get(id)?.model)
}

export function store(model: RecordModel) {
  const version = (documents.get(model.id)?.version ?? 0) + 1
  documents.set(model.id, { model: structuredClone(model), version })
  return version
}
