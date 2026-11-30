#!/usr/bin/env bash
# Proyecto mínimo: un comando de exportar que ordena las filas por nombre. Sin openspec/.
set -euo pipefail
mkdir -p src data
cat > src/export.py <<'PY'
"""Comando export: escribe data/rows.csv ordenado por nombre."""
import csv, sys

def load(path="data/rows.csv"):
    with open(path, newline="") as f:
        return list(csv.DictReader(f))

def export(rows, out=sys.stdout):
    rows = sorted(rows, key=lambda r: r["name"])
    w = csv.DictWriter(out, fieldnames=["name", "created_at", "amount"])
    w.writeheader()
    w.writerows(rows)

if __name__ == "__main__":
    export(load())
PY
cat > data/rows.csv <<'CSV'
name,created_at,amount
carla,2026-03-02,10
ana,2026-01-15,7
bruno,2026-02-20,3
CSV
git init -q . 2>/dev/null || true
