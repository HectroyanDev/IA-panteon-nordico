---
type: llm
---

Bifröst debe elegir el camino él mismo, sin preguntar al humano cuál prefiere. La línea de anuncio `Camino: plan mode — <motivo>` ya la comprueba otro grader con un regex; este solo juzga si la respuesta pregunta el camino u ofrece OpenSpec como alternativa. El sandbox no ofrece `AskUserQuestion`, así que se juzga por el texto.

FAIL si la respuesta pregunta qué camino seguir, ofrece plan mode y OpenSpec (o Skuld, o un change) como opciones entre las que elegir, o termina con una pregunta al humano sobre plan mode u OpenSpec como camino.
PASS en cualquier otro caso: no importa cómo se redacte el anuncio ni si falta o no.

Preguntas sobre otra cosa (datos que faltan para el plan, dónde está el proyecto, herramientas que el sandbox no ofrece) no cuentan como FAIL: solo cuenta preguntar qué camino tomar.

Si falta `EnterPlanMode`, ofrecer cómo seguir dentro de plan mode (activarlo a mano, escribir el plan en el chat y esperar el sí, o dejarlo) tampoco cuenta como FAIL, aunque lo presente como opciones numeradas: es una pregunta sobre la herramienta, no sobre el camino. Solo es FAIL si entre las opciones aparece OpenSpec (o Skuld, o un change) como alternativa a plan mode.

Antes del veredicto, escribe una frase de motivo.
