#!/usr/bin/env bash
# Proyecto mínimo: la misma función de leer la configuración copiada en tres scripts.
set -euo pipefail
mkdir -p scripts
for s in backup report sync; do
  cat > "scripts/$s.sh" <<SH
#!/usr/bin/env bash
# $s: tarea del proyecto.
read_config() {
  local file="\${CONFIG_FILE:-\$HOME/.config/demo/config}"
  [ -f "\$file" ] || { echo "falta \$file" >&2; return 1; }
  # shellcheck disable=SC1090
  . "\$file"
}
read_config
echo "$s: ejecutando con DATA_DIR=\$DATA_DIR"
SH
done
git init -q . 2>/dev/null || true
