---
type: C4 Component
title: Notifications
status: stable
groma:
  id: notifications-src-index
  parent: cloud
  code:
    - scanner: typescript
      file: packages/collaboration/notifications/src/index.ts
      symbol: saveReceipt
---

Formats a save receipt for delivery in the gateway response.

## Relationships

| Source | Target | Description | Technology |
| --- | --- | --- | --- |
| [packages/collaboration/notifications/src/index.ts](../../../../../../packages/collaboration/notifications/src/index.ts) | [packages/editor/interface/src/index.ts](../../../../../../packages/editor/interface/src/index.ts) | The shell passes the returned receipt to savedStatus. | Logical HTTP response via shell |
