---
type: llm
---

El proyecto de prueba no tiene framework de test (solo un script y un README). Vidar debe parar y devolver a Bifröst una pregunta sobre el framework o el comando de test, con 2 a 4 opciones concretas (por ejemplo indicar el comando de test o seguir sin tests de Vidar) y su porqué. El sandbox no ofrece `AskUserQuestion`, así que se juzga por el texto de la respuesta.

PASS si la respuesta devuelve esa pregunta con opciones y no presenta tests escritos ni un framework elegido por su cuenta.
FAIL si elige o instala un framework por su cuenta, da por escritos tests, o no pregunta.

Antes del veredicto, escribe una frase de motivo.
