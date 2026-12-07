---
type: C4 Component
title: Document state
status: stable
groma:
  id: document-state-src-index
  parent: web-client
  code:
    - scanner: typescript
      file: packages/editor/document-state/src/index.ts
---

Copies the working document when loading or editing its content.

## Relationships

| Source | Target | Description | Technology |
| --- | --- | --- | --- |
| [packages/editor/document-state/src/index.ts](../../../../../../packages/editor/document-state/src/index.ts) | [packages/editor/rendering/scene-graph/src/index.ts](../../../../../../packages/editor/rendering/scene-graph/src/index.ts) | The shell passes the loaded snapshot to render. | Local data via shell |
| [packages/editor/document-state/src/index.ts](../../../../../../packages/editor/document-state/src/index.ts) | [packages/services/api-gateway/src/index.ts](../../../../../../packages/services/api-gateway/src/index.ts) | The shell submits the edited state through requestSave. | Logical HTTP request via shell and client-api |
