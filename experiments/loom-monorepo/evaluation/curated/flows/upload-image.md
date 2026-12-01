---
type: Groma Flow
title: Upload an image
groma:
  id: upload-image
---

An illustrative Loom scenario, not live traffic.

## Steps

| From | To | Action |
| --- | --- | --- |
| [Application shell](../systems/loom/containers/web-client/components/web-src-index.md "web-src-index") | [API Gateway](../systems/loom/containers/cloud/components/api-gateway-src-index.md "api-gateway-src-index") | Request upload |
| [API Gateway](../systems/loom/containers/cloud/components/api-gateway-src-index.md "api-gateway-src-index") | [Uploads](../systems/loom/containers/cloud/components/uploads-src-index.md "uploads-src-index") | Store image |
| [Uploads](../systems/loom/containers/cloud/components/uploads-src-index.md "uploads-src-index") | [Processing](../systems/loom/containers/cloud/components/processing-src-index.md "processing-src-index") | Prepare preview |
| [Processing](../systems/loom/containers/cloud/components/processing-src-index.md "processing-src-index") | [Catalog](../systems/loom/containers/cloud/components/catalog-src-index.md "catalog-src-index") | Add to library |
| [Catalog](../systems/loom/containers/cloud/components/catalog-src-index.md "catalog-src-index") | [Application shell](../systems/loom/containers/web-client/components/web-src-index.md "web-src-index") | Show image |
