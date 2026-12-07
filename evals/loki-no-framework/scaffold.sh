#!/usr/bin/env bash
# Proyecto mínimo sin framework de test: un script y un README, con `main` y una rama con cambios.
set -euo pipefail
git init -q -b main .
git config user.name eval
git config user.email eval@example.com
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
git add -A
git commit -q -m "chore: proyecto inicial"
git checkout -q -b feature/shout
cat > scripts/greet.sh <<'SH'
#!/usr/bin/env bash
# greet: imprime un saludo; con --shout, en mayúsculas.
if [ "${1:-}" = "--shout" ]; then
  echo "hola ${2:-mundo}" | tr '[:lower:]' '[:upper:]'
else
  echo "hola ${1:-mundo}"
fi
SH
git commit -q -am "feat: flag --shout"
