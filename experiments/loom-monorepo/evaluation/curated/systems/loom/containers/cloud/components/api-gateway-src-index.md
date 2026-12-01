---
type: C4 Component
title: API Gateway
status: stable
groma:
  id: api-gateway-src-index
  parent: cloud
  code:
    - scanner: typescript
      file: packages/services/api-gateway/src/index.ts
      symbol: handle
---

Routes local HTTP messages to document and asset operations.

## Relationships

| Source | Target | Description | Technology |
| --- | --- | --- | --- |
| [packages/services/api-gateway/src/index.ts](../../../../../../packages/services/api-gateway/src/index.ts) | [packages/assets/uploads/src/index.ts](../../../../../../packages/assets/uploads/src/index.ts) | Dispatches the image request to upload. | TypeScript call |
| [packages/services/api-gateway/src/index.ts](../../../../../../packages/services/api-gateway/src/index.ts) | [packages/services/document-service/src/index.ts](../../../../../../packages/services/document-service/src/index.ts) | Delegates document reads and writes. | TypeScript call |
