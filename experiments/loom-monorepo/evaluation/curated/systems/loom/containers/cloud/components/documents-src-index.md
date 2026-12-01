---
type: C4 Component
title: Documents
status: stable
groma:
  id: documents-src-index
  parent: cloud
  code:
    - scanner: typescript
      file: packages/storage/documents/src/index.ts
---

Stores versioned copies of fictional document models in memory.

## Relationships

| Source | Target | Description | Technology |
| --- | --- | --- | --- |
| [packages/storage/documents/src/index.ts](../../../../../../packages/storage/documents/src/index.ts) | [packages/services/document-service/src/index.ts](../../../../../../packages/services/document-service/src/index.ts) | Returns a copy of the stored model. | Function return |
