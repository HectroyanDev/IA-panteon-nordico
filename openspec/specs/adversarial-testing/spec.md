# adversarial-testing Specification

## Purpose
Loki ataca a petición lo implementado en un change, un plan o una rama, y entrega cada rotura confirmada como un test que falla, sin tocar el código de producción.

## Requirements

### Requirement: REQ-001 Ataque bajo demanda a lo implementado
Como mantenedor del panteón quiero lanzar a Loki con `/loki` para que intente romper lo implementado (casos límite, entradas hostiles, condiciones de carrera) para saber si el cambio aguanta, no solo si cumple la spec.

Loki SHALL correr solo cuando el humano escribe `/loki` y MUST NOT modificar código de producción ni publicar en PRs. Sin un framework de test reconocible, MUST parar y devolver la pregunta a Bifröst.

#### Scenario: Objetivo del ataque
- **WHEN** lanzas `/loki <change>`, `/loki` con un plan aprobado en curso o `/loki` sin ninguno de los dos
- **THEN** Loki ataca, respectivamente, lo implementado en ese change OpenSpec, lo implementado para ese plan, o el diff de la rama actual contra `main`

#### Scenario: Rotura confirmada
- **WHEN** Loki confirma una rotura
- **THEN** escribe un test que falla y la reproduce, con el framework y las convenciones del repo, y la incluye en su informe con cómo reproducirla y su gravedad

#### Scenario: Sin tocar producción
- **WHEN** Loki termina
- **THEN** no ha modificado el código de producción; solo ha escrito los tests de las roturas confirmadas

#### Scenario: Arreglo con permiso
- **WHEN** el informe tiene roturas
- **THEN** Bifröst te las presenta y te pregunta si Brokkr las arregla; con un sí, Brokkr arregla y los tests de Loki deben quedar en verde; con un no, Brokkr marca cada test de Loki como saltado con el mecanismo del framework, con el motivo y la rotura descritos en el propio test, sin borrarlo ni cambiar sus aserciones, y la suite no falla por ellos

#### Scenario: Nunca automático
- **WHEN** no lanzas `/loki`
- **THEN** Loki no corre en ningún camino, tampoco en los cambios de la lista crítica
