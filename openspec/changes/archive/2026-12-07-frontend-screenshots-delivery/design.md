# Design

Se escribe porque hay ambigüedad técnica: Heimdall corre en un subagente sin `AskUserQuestion` y la captura del navegador integrado (`computer screenshot`) devuelve una imagen al modelo, no un archivo que `SendUserFile` pueda enviar.

## D1 Sección `## Frontend`

Mismo formato en el plan (después de `Enfoque`) y en `proposal.md` (después de `What Changes`):

```markdown
## Frontend
- Arranque: <comando> en <URL base>   (o "desconocido")
- <pantalla>: <URL o ruta> — <cómo llegar: estado, datos, usuario de prueba>
```

Odín la escribe en plan mode y pregunta las pantallas si el cambio toca frontend y no las sabe. Skuld la escribe en OpenSpec a partir de las historias; si no puede nombrar las pantallas, es un bloqueo que devuelve a Bifröst. Es opcional: las cuatro secciones obligatorias del plan no cambian (`plan-mode-path/REQ-003`).

## D2 Arranque y captura

Heimdall arranca la app con el comando de `Arranque` (Bash en segundo plano) o usa la URL si ya está levantada, y la para al terminar. No crea `.claude/launch.json` ni ningún archivo en el repo. Captura a archivo con Chrome sin cabeza, el patrón de `mockups-build/scripts/check.sh`:

```bash
google-chrome --headless=new --hide-scrollbars --window-size=1440,900 --screenshot=<dir>/<pantalla>-escritorio.png <url>
google-chrome --headless=new --hide-scrollbars --window-size=390,844  --screenshot=<dir>/<pantalla>-movil.png <url>
```

Si una pantalla necesita interacción que una URL no da, Heimdall puede usar el navegador integrado para comprobarla, pero sin archivo no cuenta como captura: se trata como en D4.

## D3 Dónde quedan

Bifröst pasa en el encargo `Capturas en: <scratchpad>/capturas/<change o plan>/`. Es la única escritura de Heimdall (excepción a "Write no file"). El informe añade una tabla `pantalla | tamaño | ruta | qué enseña`, que Bifröst usa para el caption de cada `SendUserFile`.

## D4 Sin app o sin pantalla

Heimdall devuelve a Bifröst la pregunta con opciones (`Indicar comando o URL` / `Dispensar capturas`) y el porqué. Con un comando o URL, Bifröst vuelve a cargar a Heimdall con la respuesta. Con dispensa, en OpenSpec Bifröst la anota como `DEC-NNN` en `decisions.md`; en plan mode va en el encargo. La dispensa no es un hallazgo de Heimdall y la entrega dice que no hay capturas y por qué. Cuando arranca la app, la validación sigue igual y las capturas no cambian el veredicto salvo que una pantalla declarada falle.
