import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import type { Component } from '../model/architecture'
import type { Emphasis } from '../workflows/overlay'
import { Icon } from '../ui/Icon'

export type ParticipantNode = Node<
  {
    component: Component
    context: string
    selected: boolean
    interactive: boolean
    emphasis: Emphasis
    arriving: boolean
    select: (id: string) => void
    inspect?: (trigger: HTMLButtonElement) => void
  },
  'participant'
>

export function WorkflowNode({ data }: NodeProps<ParticipantNode>) {
  const { component, selected, interactive } = data
  return (
    <>
      <Handle
        id="out"
        type="source"
        position={Position.Right}
        isConnectable={false}
      />
      <Handle
        id="in"
        type="target"
        position={Position.Left}
        isConnectable={false}
      />
      <div
        className={`node-unit closed steady workflow-node ${component.color} ${data.emphasis}${selected ? ' selected' : ''}${data.arriving ? ' arriving' : ''}`}
      >
        <div className="shell-outline" />
        <button
          className="node-card nopan nodrag"
          disabled={!interactive}
          aria-label={component.name}
          aria-pressed={selected}
          title={component.description}
          onClick={() => data.select(component.id)}
        >
          <span className="node-icon">
            <Icon name={component.icon} size={24} />
          </span>
          <span className="participant-label">
            <strong>{component.name}</strong>
            <small>{data.context}</small>
          </span>
        </button>
        {interactive && data.inspect && (
          <button
            type="button"
            className="inspect-component nopan nodrag"
            aria-label={`Inspect ${component.name}`}
            aria-haspopup="dialog"
            onClick={(e) => {
              e.stopPropagation()
              data.inspect?.(e.currentTarget)
            }}
          >
            <Icon name="info" size={16} />
          </button>
        )}
      </div>
    </>
  )
}
