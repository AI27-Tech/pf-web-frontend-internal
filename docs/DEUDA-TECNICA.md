# Deuda técnica

Deuda aceptada de forma explícita. Cada entrada lleva fecha, origen y condición de salida.

## `eslint-plugin-jsx-a11y` declara peer `eslint` hasta 9

- **Fecha:** 2026-12-16
- **Origen:** revisión del PR #61 (decidido por el Lead).
- **Qué hay:** `eslint-plugin-jsx-a11y@6.10.2` declara `eslint` hasta la versión 9 como peer. El repo usa `eslint@10.10.0`. pnpm solo emite un aviso; el lint, las pruebas y el e2e pasan.
- **Riesgo:** una regla del plugin podría dejar de funcionar con eslint 10 sin que el lint lo señale.
- **Condición de salida:** cuando el plugin publique una versión compatible con eslint 10, actualizar la dependencia y quitar esta entrada.
