import type { ReactNode } from 'react'
import type { Component } from '../model/architecture'
import type { ComponentDetails } from '../inspector/model'
import { ComponentDetailsContent } from '../inspector/ComponentInspector'

export function AtlasInspector({
  component,
  details,
  context,
  onClose,
  children,
}: {
  component: Component
  details?: ComponentDetails
  context: string
  onClose: () => void
  children?: ReactNode
}) {
  return (
    <aside
      id="atlas-inspector"
      className="atlas-inspector"
      aria-label="Component details"
    >
      <header className="inspector-heading">
        <h2 aria-live="polite">{component.name}</h2>
        <button
          aria-label="Close component details"
          title="Collapse details"
          onClick={onClose}
        >
          ×
        </button>
      </header>
      <ComponentDetailsContent
        component={component}
        details={details}
        context={context}
      >
        {children}
      </ComponentDetailsContent>
    </aside>
  )
}
