---
type: C4 Component
title: Document service
status: stable
groma:
  id: document-service-src-index
  parent: cloud
  code:
    - scanner: typescript
      file: packages/services/document-service/src/index.ts
---

Loads persisted models and announces successful saves.

## Relationships

| Source | Target | Description | Technology |
| --- | --- | --- | --- |
| [packages/services/document-service/src/index.ts](../../../../../../packages/services/document-service/src/index.ts) | [packages/storage/documents/src/index.ts](../../../../../../packages/storage/documents/src/index.ts) | Loads a saved model or stores an edited model and revision. | In-memory storage adapter |
| [packages/services/document-service/src/index.ts](../../../../../../packages/services/document-service/src/index.ts) | [packages/editor/document-state/src/index.ts](../../../../../../packages/editor/document-state/src/index.ts) | The shell snapshots the model returned through the gateway and client adapter. | Logical response and local snapshot |
| [packages/services/document-service/src/index.ts](../../../../../../packages/services/document-service/src/index.ts) | [packages/collaboration/notifications/src/index.ts](../../../../../../packages/collaboration/notifications/src/index.ts) | Builds a save receipt after persisting the new revision. | TypeScript call |
