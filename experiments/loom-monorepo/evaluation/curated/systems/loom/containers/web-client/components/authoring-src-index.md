---
type: C4 Component
title: Authoring
status: stable
groma:
  id: authoring-src-index
  parent: web-client
  code:
    - scanner: typescript
      file: packages/editor/authoring/src/index.ts
      symbol: editText
---

Applies a text edit and captures the previous state.

## Relationships

| Source | Target | Description | Technology |
| --- | --- | --- | --- |
| [packages/editor/authoring/src/index.ts](../../../../../../packages/editor/authoring/src/index.ts) | [packages/editor/document-state/src/index.ts](../../../../../../packages/editor/document-state/src/index.ts) | Applies edited text using replaceText. | TypeScript call |
