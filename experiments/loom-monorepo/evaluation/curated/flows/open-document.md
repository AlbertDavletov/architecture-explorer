---
type: Groma Flow
title: Open a document
groma:
  id: open-document
---

An illustrative Loom scenario, not live traffic.

## Steps

| From | To | Action |
| --- | --- | --- |
| [Application shell](../systems/loom/containers/web-client/components/web-src-index.md "web-src-index") | [API Gateway](../systems/loom/containers/cloud/components/api-gateway-src-index.md "api-gateway-src-index") | Open document |
| [API Gateway](../systems/loom/containers/cloud/components/api-gateway-src-index.md "api-gateway-src-index") | [Document service](../systems/loom/containers/cloud/components/document-service-src-index.md "document-service-src-index") | Route the request |
| [Document service](../systems/loom/containers/cloud/components/document-service-src-index.md "document-service-src-index") | [Documents](../systems/loom/containers/cloud/components/documents-src-index.md "documents-src-index") | Find saved content |
| [Documents](../systems/loom/containers/cloud/components/documents-src-index.md "documents-src-index") | [Document service](../systems/loom/containers/cloud/components/document-service-src-index.md "document-service-src-index") | Read document |
| [Document service](../systems/loom/containers/cloud/components/document-service-src-index.md "document-service-src-index") | [Document state](../systems/loom/containers/web-client/components/document-state-src-index.md "document-state-src-index") | Load into editor |
| [Document state](../systems/loom/containers/web-client/components/document-state-src-index.md "document-state-src-index") | [Scene graph](../systems/loom/containers/web-client/components/scene-graph-src-index.md "scene-graph-src-index") | Show document |
