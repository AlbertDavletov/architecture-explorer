export interface AtlasConfig {
  spacing: {
    paddingX: number
    paddingTop: number
    paddingBottom: number
    columnGap: number
    rowGap: number
  }
  regions: {
    id: string
    name: string
    description: string
    x: number
    y: number
    columns: number
    members: string[]
  }[]
}
const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const text = (v: unknown): v is string =>
  typeof v === 'string' && v.trim().length > 0
const finite = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v)
export function parseAtlasConfig(value: unknown): AtlasConfig {
  if (
    !record(value) ||
    !record(value.spacing) ||
    !Array.isArray(value.regions) ||
    !value.regions.length
  )
    throw Error('Atlas configuration needs spacing and regions.')
  for (const key of [
    'paddingX',
    'paddingTop',
    'paddingBottom',
    'columnGap',
    'rowGap',
  ]) {
    const n = value.spacing[key]
    if (!finite(n) || n < 0) throw Error(`Invalid atlas spacing: ${key}`)
  }
  const ids = new Set<string>()
  for (const r of value.regions) {
    if (
      !record(r) ||
      !text(r.id) ||
      !text(r.name) ||
      !text(r.description) ||
      !finite(r.x) ||
      !finite(r.y) ||
      !finite(r.columns) ||
      !Number.isInteger(r.columns) ||
      r.columns < 1 ||
      !Array.isArray(r.members) ||
      !r.members.length ||
      !r.members.every(text) ||
      r.columns > r.members.length
    )
      throw Error(
        'Invalid atlas region: IDs, text, finite position, columns and members are required.',
      )
    if (ids.has(r.id)) throw Error(`Duplicate atlas region: ${r.id}`)
    ids.add(r.id)
  }
  return value as unknown as AtlasConfig
}
