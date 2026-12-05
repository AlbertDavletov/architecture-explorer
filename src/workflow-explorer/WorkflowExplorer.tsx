import { useState } from 'react'
import { architecture } from '../model/architecture'
import { createWorkflowCatalog } from '../workflows/catalog'

const catalog = (() => {
  try {
    return { workflows: createWorkflowCatalog(architecture), error: undefined }
  } catch (error) {
    return {
      workflows: [],
      error: error instanceof Error ? error.message : String(error),
    }
  }
})()
export function WorkflowExplorer({ active: _active }: { active: boolean }) {
  const [id, setId] = useState('')
  return (
    <section className="workflow-explorer" aria-label="Workflow canvas">
      <div className="workflow-empty">
        <h1>Understand an operation</h1>
        <p>Choose a workflow to see its participants and ordered steps.</p>
        <select
          aria-label="Workflow"
          value={id}
          onChange={(e) => setId(e.target.value)}
        >
          <option value="" disabled>
            Choose a workflow
          </option>
          {catalog.workflows.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
        {catalog.error && <p role="alert">{catalog.error}</p>}
      </div>
    </section>
  )
}
