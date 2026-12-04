#!/usr/bin/env bash
# Proyecto mínimo: change OpenSpec add-export-sort ya implementado (T-1..T-3 marcadas).
set -euo pipefail
mkdir -p src tests openspec/specs/export openspec/changes/add-export-sort/specs/export
cat > src/export.ts <<'TS'
export type Row = { name: string; createdAt: string };
export function exportRows(rows: Row[]): Row[] {
  return [...rows].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.name.localeCompare(b.name));
}
TS
cat > tests/export.test.ts <<'TS'
import { exportRows } from "../src/export";
const out = exportRows([{ name: "b", createdAt: "2026-02-01" }, { name: "a", createdAt: "2026-01-01" }]);
if (out[0].name !== "a") throw new Error("orden por fecha");
TS
cat > openspec/specs/export/spec.md <<'MD'
# export Specification

## Purpose
Exportar las filas del proyecto.

## Requirements
### Requirement: REQ-001 Exportar filas
El comando SHALL exportar todas las filas.

#### Scenario: Exportación completa
- **WHEN** se exporta
- **THEN** salen todas las filas
MD
cat > openspec/changes/add-export-sort/proposal.md <<'MD'
## Why
Las filas deben salir ordenadas por fecha.

## What Changes
- El export ordena por `createdAt` y desempata por nombre.
MD
cat > openspec/changes/add-export-sort/specs/export/spec.md <<'MD'
## ADDED Requirements
### Requirement: REQ-002 Orden por fecha
Como usuario quiero el export ordenado por fecha para leerlo en orden cronológico.

#### Scenario: Orden ascendente
- **WHEN** se exporta
- **THEN** las filas salen de la más antigua a la más reciente, con empate por nombre
MD
cat > openspec/changes/add-export-sort/tasks.md <<'MD'
## 1. Orden
- [x] 1.1 T-1 Ordenar por `createdAt` en `src/export.ts`. Cubre: export/REQ-002
- [x] 1.2 T-2 Desempatar por nombre. Cubre: export/REQ-002
- [x] 1.3 T-3 Test en `tests/export.test.ts`. Cubre: export/REQ-002
MD
git init -q . 2>/dev/null || true
