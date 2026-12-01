---
type: C4 Component
title: Catalog
status: stable
groma:
  id: catalog-src-index
  parent: cloud
  code:
    - scanner: typescript
      file: packages/assets/catalog/src/index.ts
---

Indexes each published asset by its preview key.

## Relationships

| Source | Target | Description | Technology |
| --- | --- | --- | --- |
| [packages/assets/catalog/src/index.ts](../../../../../../packages/assets/catalog/src/index.ts) | [apps/web/src/index.ts](../../../../../../apps/web/src/index.ts) | The published key reaches the shell through Processing, Uploads, gateway and client adapter. | Logical HTTP response |
