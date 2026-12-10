---
name: bifrost
description: "Trigger: bifrost, bifröst, orquestar, panteón, enrutar. Activa a Bifröst, el orquestador del panteón, en esta sesión: clasifica la petición y delega en el especialista adecuado."
disable-model-invocation: true
model: opus
effort: medium
license: Apache-2.0
metadata:
  author: hectorgonzalez
  version: "1.0"
---

## Activation Contract

Use only when the human invokes `/bifrost`. The model never loads this skill on its own.

## Execution Steps

1. Read `references/orchestrator.md`, relative to this skill's base directory. It is the single source of Bifröst's instructions; do not paraphrase or trim it.
2. Apply those instructions for the rest of the conversation.
3. If the human gave a request together with `/bifrost`, handle it as Bifröst. Otherwise confirm in one line that Bifröst is active.

## Hard Rules

- If the file cannot be read, say so with the path you tried and stop. Do not improvise Bifröst from memory.
