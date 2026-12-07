import assert from 'node:assert/strict'
import test from 'node:test'
import { handle } from '@loom/api-gateway'
import { lookup } from '@loom/catalog'
import { openWorkspace } from '@loom/desktop'
import { readFile } from '@loom/files'
import { latestRevision } from '@loom/live-sessions'
import { readDocument } from '@loom/mobile'
import { openDocument, saveChanges, uploadImage } from '@loom/web'

// Only the test harness connects the client and gateway in one process.
function connect(t) {
  t.mock.method(globalThis, 'fetch', (path, options) =>
    handle(new Request(new URL(path, 'https://loom.invalid'), options)))
}

test('open the same seeded document from all three clients', async t => {
  connect(t)
  const { model, preview } = await openDocument('demo')
  assert.equal(preview, 'Loom')
  assert.deepEqual((await openWorkspace('demo')).document, model)
  assert.equal(await readDocument('demo'), model.text)
  await assert.rejects(openDocument('missing'), /404/)
})

test('publish a preview after storing the original', async t => {
  connect(t)
  const preview = await uploadImage('cover', 'synthetic pixels')
  assert.equal(readFile('original/cover'), 'synthetic pixels')
  assert.equal(lookup('cover'), preview)
  assert.equal(readFile(preview), 'syntheti')
})

test('save an edit, confirm its revision, and render the persisted model', async t => {
  connect(t)
  const model = { id: 'draft', text: 'Before', images: ['preview/cover'] }
  const edit = await saveChanges(model, 'After')
  assert.deepEqual(edit.undo(), model)
  assert.equal(edit.status, 'Saved · draft v1')
  assert.equal(latestRevision('draft'), 1)
  assert.equal((await openDocument('draft')).preview, 'After\n[image preview/cover]')
})
