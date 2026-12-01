---
type: Groma Flow
title: Save changes
groma:
  id: save-changes
---

An illustrative Loom scenario, not live traffic.

## Steps

| From | To | Action |
| --- | --- | --- |
| [Authoring](../systems/loom/containers/web-client/components/authoring-src-index.md "authoring-src-index") | [Document state](../systems/loom/containers/web-client/components/document-state-src-index.md "document-state-src-index") | Apply your edit |
| [Document state](../systems/loom/containers/web-client/components/document-state-src-index.md "document-state-src-index") | [API Gateway](../systems/loom/containers/cloud/components/api-gateway-src-index.md "api-gateway-src-index") | Request a save |
| [API Gateway](../systems/loom/containers/cloud/components/api-gateway-src-index.md "api-gateway-src-index") | [Document service](../systems/loom/containers/cloud/components/document-service-src-index.md "document-service-src-index") | Route the save |
| [Document service](../systems/loom/containers/cloud/components/document-service-src-index.md "document-service-src-index") | [Documents](../systems/loom/containers/cloud/components/documents-src-index.md "documents-src-index") | Save document |
| [Document service](../systems/loom/containers/cloud/components/document-service-src-index.md "document-service-src-index") | [Notifications](../systems/loom/containers/cloud/components/notifications-src-index.md "notifications-src-index") | Confirm saved state |
| [Notifications](../systems/loom/containers/cloud/components/notifications-src-index.md "notifications-src-index") | [Interface](../systems/loom/containers/web-client/components/interface-src-index.md "interface-src-index") | Show saved status |
