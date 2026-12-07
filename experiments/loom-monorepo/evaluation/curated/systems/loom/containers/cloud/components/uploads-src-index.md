---
type: C4 Component
title: Uploads
status: stable
groma:
  id: uploads-src-index
  parent: cloud
  code:
    - scanner: typescript
      file: packages/assets/uploads/src/index.ts
      symbol: upload
---

Stores the original file before requesting preview processing.

## Relationships

| Source | Target | Description | Technology |
| --- | --- | --- | --- |
| [packages/assets/uploads/src/index.ts](../../../../../../packages/assets/uploads/src/index.ts) | [packages/assets/processing/src/index.ts](../../../../../../packages/assets/processing/src/index.ts) | Requests a preview after writing the original file. | TypeScript call |
