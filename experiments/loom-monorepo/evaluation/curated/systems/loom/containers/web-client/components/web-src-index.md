---
type: C4 Component
title: Application shell
status: stable
groma:
  id: web-src-index
  parent: web-client
  code:
    - scanner: typescript
      file: apps/web/src/index.ts
---

Opens the editor, saves edited documents and receives uploaded asset references.

## Relationships

| Source | Target | Description | Technology |
| --- | --- | --- | --- |
| [apps/web/src/index.ts](../../../../../../apps/web/src/index.ts) | [packages/services/api-gateway/src/index.ts](../../../../../../packages/services/api-gateway/src/index.ts) | The shell requests a document or uploads an image through the shared client adapter. | HTTP via client-api |
