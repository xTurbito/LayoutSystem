# modulo-agente: modulo Agente (proxy .NET + UI) del motor de config

Objetivo: modulo B del contrato `/panel/config` (agent-core `docs/contrato-panel-config.md`): proxy
server-side en api-layout y UI en front-layout para editar, previsualizar, publicar, revertir y probar la
config del agente. Rama `feat/modulo-agente`. Agente de prueba: Jisa en `http://localhost:8000`.

## Specs

- S1. L1 verbatim: "simon para eso quiero que me levantes el proyecto para que lo pueda ir viendo
  mientras lo construyes" (contexto: construir el modulo B en LayoutSystem contra un agente real).
- S2. El modulo B no guarda nada propio: proxy server-side + UI. La `PANEL_API_KEY` solo vive en el
  backend (user-secrets / config), nunca llega al navegador.
- S3. Proxy tipado (HttpClient + Options: `BaseUrl`, `ApiKey`, timeout). Manda
  `Authorization: Bearer <PANEL_API_KEY>`, `X-Panel-User` (id) y `X-Panel-User-Name` (percent-encoded
  UTF-8). Respeta la tabla de reintentos del contrato: `GET` se puede reintentar; `PUT` borrador, publicar,
  revertir y chat nunca se reintentan.
- S4. Los errores del agente (`{"codigo", "mensaje"}` con su HTTP) llegan al front tal cual. Si el agente
  no responde, el proxy responde con su propio codigo estable (no un 500 crudo). Excepcion: un 401/403 del
  agente (clave mal puesta) sale como 502 `AGENTE_NO_AUTORIZADO`, para que el front no lo tome como sesion vencida.
- S5. Permisos: `Agente.View` (leer secciones, borrador, versiones, vista previa), `Agente.Edit` (guardar,
  descartar, rebase, chat de prueba), `Agente.Publicar` (publicar y revertir).
- S6. Auditoria fuerte en el panel (`IAuditLogService` + `ICurrentUserContext`) de guardar, descartar,
  rebase, publicar y revertir.
- S7. UI: editor por seccion (generico desde `json_schema`), vista previa con etiqueta de fuente/version,
  publicar con nota, historial con revertir, chat de prueba. Base: `modules/volt` de AgendaBicimoto.

## Tasks

| ID | S# | Ruta | Estado | Commit |
|----|----|------|--------|--------|
| T1 | S2-S6 | inline | hecho | 7dbfa9e, 4a777ec, 2692fea |
| T2 | S7 | inline | hecho | (este commit) |

Risk: item 2 (permiso nuevo y llave del agente), item 3 (consume el contrato del agente).

## Log

- L1 (2026-12-03) Miguel: "simon para eso quiero que me levantes el proyecto para que lo pueda ir viendo
  mientras lo construyes". Luego (jisa-agent) "simon vamos con eso": Jisa migrado al motor para que el
  modulo le pegue a un agente real.
- L2 T1: mapa (explorador): la policy compara el NOMBRE de la accion -> `ModuleAction.Publish` y policy
  `Agente.Publish` (no `Publicar`); el validador de roles topaba en 31 -> 63. Sin proyecto de tests: se agrega
  `apilayout.Tests` (xUnit, como AgendaBicimoto). RED: no compila (faltan tipos) -> GREEN 21/21. Build sin
  warnings nuevos (NU1903 y NU1510 ya estaban). Smoke contra Jisa :8000: secciones/borrador/versiones/vista-previa
  200, sin token 401, seccion invalida 422 `PETICION_INVALIDA` sin llamar, monto 422 `CONTENIDO_INVALIDO`, chat
  "soy Jisa" con revisiones, reiniciar ok, guardar+descartar auditados (el 422 no). Clave en user-secrets
  `Agent:ApiKey`. Siguiente: T2 (UI) y verificador independiente de T1 (Risk item 2).
- L3 Verificador independiente de T1: S2-S6 PASS, sin bloqueantes, 21/21. Se atienden 2 hallazgos: 401/403 del
  agente -> 502 `AGENTE_NO_AUTORIZADO` (S4 ajustado) y la auditoria ya no convierte un exito en 500 ni se cancela
  con el request. Sus probes quedan como regresion (session ids inseguros, CRLF en el nombre, GET cancelado no se
  reintenta). RED 3 -> GREEN 29/29. No atendidos (informativos): largo de `nota` sin tope propio (el cuerpo ya
  topa en 64 KB) y el numero de version no queda en la auditoria de publicar.
- L4 T2: front `modules/agente` (pestaña por seccion + Historial, editor generico desde json_schema, vista previa
  con etiqueta version/revisiones, chat de prueba, publicar con nota, revertir, descartar, rebase). Permiso
  `Publish` en types, `useModulePermissions` y el editor de roles; icono `bot`; ruta `/agente`. Se agrega vitest
  (devDependency, misma version que AgendaBicimoto) para la logica pura. RED (modulos inexistentes) -> GREEN 10/10.
  `tsc -b` y `npm run build` ok; lint del modulo limpio (4 errores previos en router/index.tsx). Playwright contra
  Jisa: vista previa, chat "Soy Jisa" v1, historial, movil 390px, validacion en vivo, guardar -> vista previa
  `v1 + borrador agente r3` -> descartar; 0 errores de consola. No se publico nada.
  Pendiente fuera de T2: titulos de campo legibles del lado de Jisa (`Field(title=...)`; hoy "Nombre Asistente").
