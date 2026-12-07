#!/usr/bin/env bash
# Proyecto mínimo sin framework de test: un script y un README, sin manifiesto ni tests.
set -euo pipefail
mkdir -p scripts
cat > scripts/greet.sh <<'SH'
#!/usr/bin/env bash
# greet: imprime un saludo.
echo "hola ${1:-mundo}"
SH
cat > README.md <<'MD'
# demo

Un script (`scripts/greet.sh`) que imprime un saludo.
MD
git init -q . 2>/dev/null || true
