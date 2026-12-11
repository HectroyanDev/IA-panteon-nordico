#!/usr/bin/env bash
# Pruebas de scripts/signals.ts con un almacén temporal (NORDIC_SIGNALS_DIR): nunca toca el real.
# Sin red ni modelo. Necesita `bun` y `git`.
# Uso: bash tests/signals_test.sh
set -uo pipefail

SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
SCRIPT="$SRC_DIR/scripts/signals.ts"
FIXTURE="$SRC_DIR/tests/fixtures/signals/aggregate-result.json"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/nordic-signals-test.XXXXXX")"
OUT="$WORK/out.txt"
trap 'rm -rf "$WORK"' EXIT

if ! command -v bun >/dev/null 2>&1; then
  echo "tests/signals_test.sh: no encuentro \`bun\` en el PATH" >&2
  exit 1
fi

PASS=0 FAIL=0 ERRORS=()
fail()     { ERRORS+=("$*"); }
rc_is()    { [ "$RC" = "$1" ] || fail "código $RC, esperado $1 ($(tr '\n' '|' <"$OUT" | cut -c1-200))"; }
out_has()  { grep -qF -- "$1" "$OUT" || fail "la salida no contiene: $1 ($(tr '\n' '|' <"$OUT" | cut -c1-200))"; }
files_in() { find "$NORDIC_SIGNALS_DIR/$1" -name '*.json' 2>/dev/null | wc -l | tr -d ' '; }
count_is() { [ "$(files_in "$1")" = "$2" ] || fail "archivos en $1: $(files_in "$1"), esperados $2"; }
# add <json>: pasa el JSON por stdin
add()      { printf '%s' "$1" | bun "$SCRIPT" add >"$OUT" 2>&1; RC=$?; }
run()      { bun "$SCRIPT" "$@" </dev/null >"$OUT" 2>&1; RC=$?; }
jq_()      { bun -e "const d=JSON.parse(require('fs').readFileSync('$OUT','utf8'));console.log($1)"; }

case_() { CURRENT="$1"; ERRORS=(); export NORDIC_SIGNALS_DIR="$WORK/store.$RANDOM"; }
end_case() {
  if [ "${#ERRORS[@]}" -eq 0 ]; then
    PASS=$((PASS + 1)); printf 'ok   %s\n' "$CURRENT"
  else
    FAIL=$((FAIL + 1)); printf 'FAIL %s\n' "$CURRENT"; printf '       - %s\n' "${ERRORS[@]}"
  fi
}

VALID='{"source":"heimdall","origin":{"kind":"change","id":"add-x"},"severity":"CRITICAL","subject":"brokkr","description":"T-2 sin implementar"}'

case_ "add: una señal válida se guarda con schema_version, at y repo"
add "$VALID"; rc_is 0; count_is heimdall 1
run list; rc_is 0
[ "$(jq_ 'd.length + "|" + d[0].schema_version + "|" + (typeof d[0].at) + "|" + (d[0].repo.length > 0)')" = "1|1|string|true" ] || fail "campos completados: $(jq_ 'JSON.stringify(d[0])')"
end_case

case_ "add: un array de varias señales, de fuentes distintas"
add "[$VALID,{\"source\":\"eval\",\"origin\":{\"kind\":\"eval-run\",\"id\":\"run-1\"},\"severity\":\"fail\",\"description\":\"caso en rojo\"}]"
rc_is 0; count_is heimdall 1; count_is eval 1
end_case

case_ "add: sin description se rechaza con salida 1 y no escribe"
add '{"source":"heimdall","origin":{"kind":"change","id":"add-x"},"severity":"WARNING","subject":"x"}'
rc_is 1; out_has 'description obligatoria'; count_is heimdall 0
end_case

case_ "add: fuente, origen y severidad inválidos se rechazan"
add '{"source":"otra","origin":{"kind":"change","id":"a"},"severity":"WARNING","description":"d"}'; rc_is 1
add '{"source":"var","origin":{"kind":"plan","id":"p"},"severity":"desvío","description":"d"}'; rc_is 1
add '{"source":"heimdall","origin":{"kind":"change"},"severity":"WARNING","description":"d"}'; rc_is 1
add '{"source":"heimdall","origin":{"kind":"change","id":"a"},"severity":"grave","description":"d"}'; rc_is 1
add 'no es json'; rc_is 1
count_is var 0; count_is heimdall 0
end_case

case_ "add: un lote con una señal inválida guarda las válidas y sale con 1"
add "[$VALID,{\"source\":\"heimdall\"}]"; rc_is 1; count_is heimdall 1
end_case

case_ "repo: desde un worktree es el checkout principal"
MAIN="$WORK/main.$RANDOM"
mkdir -p "$MAIN" && git -C "$MAIN" init -q -b main && git -C "$MAIN" -c user.name=t -c user.email=t@t commit -q --allow-empty -m i
git -C "$MAIN" worktree add -q "$MAIN-wt" -b wt
(cd "$MAIN-wt" && printf '%s' "$VALID" | bun "$SCRIPT" add >"$OUT" 2>&1); RC=$?
rc_is 0
run list
[ "$(jq_ 'd[0].repo')" = "$(cd "$MAIN" && pwd -P)" ] || fail "repo: $(jq_ 'd[0].repo'), esperado $MAIN"
end_case

case_ "add-evals: un caso que pasa y otro que falla, solo el brazo with"
run add-evals "$FIXTURE"; rc_is 0; count_is eval 2
run list --source eval; rc_is 0
[ "$(jq_ 'd.map(s => s.subject + ":" + s.severity).join(",")')" = "caso-pasa:pass,caso-falla:fail" ] || fail "señales: $(jq_ 'JSON.stringify(d.map(s => s.subject + ":" + s.severity))')"
[ "$(jq_ 'd[1].description')" = "no-pregunta: judge votes: FAIL FAIL PASS" ] || fail "motivo: $(jq_ 'd[1].description')"
[ "$(jq_ 'd[1].at')" = "2026-11-30T11:03:30.000Z" ] || fail "fecha: $(jq_ 'd[1].at')"
[ "$(jq_ 'd[1].origin.kind + "|" + d[1].origin.id')" = "eval-run|signals" ] || fail "origen: $(jq_ 'JSON.stringify(d[1].origin)')"
end_case

case_ "add-evals: archivo inexistente o sin cases sale con 1"
run add-evals "$WORK/no-existe.json"; rc_is 1
echo '{}' >"$WORK/vacio.json"; run add-evals "$WORK/vacio.json"; rc_is 1
end_case

case_ "list: --since filtra por fecha"
run add-evals "$FIXTURE"
run list --since 2026-11-30T11:03:00Z; rc_is 0
[ "$(jq_ 'd.length + "|" + d[0].subject')" = "1|caso-falla" ] || fail "filtrado: $(jq_ 'JSON.stringify(d.map(s => s.subject))')"
run list --since nada; rc_is 2
end_case

case_ "list: un archivo corrupto se salta y un almacén vacío da []"
run list; rc_is 0; out_has '[]'
run add-evals "$FIXTURE"
echo 'basura {' >"$NORDIC_SIGNALS_DIR/eval/corrupto.json"
run list; rc_is 0
[ "$(jq_ 'd.length')" = "2" ] || fail "con un corrupto: $(jq_ 'd.length') señales, esperadas 2"
end_case

case_ "uso: sin subcomando sale con 2"
run; rc_is 2
end_case

printf '\n%s ok, %s fallan\n' "$PASS" "$FAIL"
[ "$FAIL" -eq 0 ]
