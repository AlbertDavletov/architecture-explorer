---
type: C4 Component
title: Processing
status: stable
groma:
  id: processing-src-index
  parent: cloud
  code:
    - scanner: typescript
      file: packages/assets/processing/src/index.ts
      symbol: preparePreview
---

Creates a short text stand-in for a thumbnail and publishes its key.

## Relationships

| Source | Target | Description | Technology |
| --- | --- | --- | --- |
| [packages/assets/processing/src/index.ts](../../../../../../packages/assets/processing/src/index.ts) | [packages/assets/catalog/src/index.ts](../../../../../../packages/assets/catalog/src/index.ts) | Publishes the generated preview key. | TypeScript call |
