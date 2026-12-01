import assert from 'node:assert/strict'
import { readFileSync, realpathSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const read = path => JSON.parse(readFileSync(path, 'utf8'))
const graph = new Map()
for (const dir of read('package.json').workspaces) {
  const pkg = read(dir + '/package.json')
  assert.match(pkg.name, /^@loom\//)
  assert.ok(!graph.has(pkg.name), 'Duplicate package ' + pkg.name)
  const entry = resolve(dir, pkg.exports['.'])
  assert.equal(realpathSync(fileURLToPath(import.meta.resolve(pkg.name))), realpathSync(entry))
  assert.equal(resolve(dir, pkg.types), entry)
  const imports = ts.preProcessFile(readFileSync(entry, 'utf8')).importedFiles
  const dependencies = Object.keys(pkg.dependencies ?? {}).sort()
  assert.deepEqual([...new Set(imports.map(i => i.fileName))].sort(), dependencies, pkg.name)
  graph.set(pkg.name, pkg)
}

const visited = new Set()
const visiting = new Set()
function visit(name) {
  if (visited.has(name)) return
  assert.ok(!visiting.has(name), 'Dependency cycle at ' + name)
  visiting.add(name)
  for (const [dep, version] of Object.entries(graph.get(name).dependencies ?? {})) {
    assert.equal(graph.get(dep)?.version, version, name + ' requires ' + dep)
    visit(dep)
  }
  visiting.delete(name)
  visited.add(name)
}

for (const name of graph.keys()) visit(name)
const edges = [...graph.values()].reduce((sum, pkg) => sum + Object.keys(pkg.dependencies ?? {}).length, 0)
assert.equal(graph.size, 21)
assert.equal(edges, 23)
console.log(`Verified ${graph.size} workspace packages, ${edges} internal dependencies and no cycles.`)
