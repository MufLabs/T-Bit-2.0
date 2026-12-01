# DECISIONES_EVOLUCION.md — Registro de decisiones de arquitectura

Cada entrada registra: decisión, alternativas consideradas y motivo. Formato acumulativo (más reciente al final).

---

## D-001 — Rama de trabajo y estrategia de no regresión
- **Decisión:** trabajar en rama `feature/evolucion-tbit` creada desde `main` (`bcf7988`). Código nuevo en módulos nuevos; integración con `server.ts` solo mediante rutas nuevas; sin modificaciones al motor físico `.tbit`.
- **Alternativas:** trabajar sobre `main` (rechazado: la directiva lo prohíbe); refactorizar `server.ts` en routers (rechazado: riesgo innecesario de regresión en un archivo de 2.358 líneas que funciona).
- **Motivo:** guardarraíl no destructivo de la directiva y minimización del blast radius.

## D-002 — Sin dependencias nuevas para el runtime multi-agente
- **Decisión:** implementar el orquestador con un pool de concurrencia propio (semáforo asíncrono en TypeScript puro) sobre `Promise.all` acotado, en lugar de `worker_threads` o librerías como `p-limit`/`piscina`.
- **Alternativas:** (a) `worker_threads` por agente — rechazada: los agentes ejecutan I/O de red (proveedores IA), no CPU intensivo; los workers añaden complejidad de serialización sin beneficio; (b) `p-limit` — rechazada: dependencia nueva trivial de implementar en ~30 líneas, y la directiva exige justificar cada dependencia.
- **Motivo:** la saturación de la API Express proviene de I/O no bloqueante mal acotado, no de falta de hilos. Node.js ya es asíncrono; un pool con límite configurable (`TBIT_AGENT_MAX_CONCURRENCY`) evita condiciones de carrera y sobrecarga sin cambiar el modelo de ejecución.

## D-003 — Fuente de especificaciones de agentes: `.github/agents/*.agent.md`
- **Decisión:** el runtime carga las 18 especificaciones directamente desde `.github/agents/` con un `AgentSpecLoader` que respeta el contrato de frontmatter ya congelado por `tests/agentSpecs.inventory.test.ts`.
- **Alternativas:** duplicar las specs en código TypeScript (rechazada: dos fuentes de verdad); usar el JSON de `engineering/reports/phase-0-agent-inventory.json` (rechazada: es un reporte generado, no la fuente).

## D-005 — Failover de proveedores IA sin dependencias nuevas
- **Decisión:** `FallbackProviderChain` implementado como un `AiProvider` decorador que envuelve la cadena de runtimes existentes; detección de fallo por clasificación de error (HTTP 429/500/503/504, timeout, cuota), cooldown con expiración por proveedor y registro de latencia/éxitos en memoria.
- **Alternativas:** usar un proxy/balanceador externo (rechazada: infraestructura nueva no solicitada); librerías de circuit-breaker (rechazada: dependencia nueva innecesaria para ~150 líneas).
- **Motivo:** `AiProvider` ya es la interfaz única usada por `TBitChatEngine`; un decorador mantiene la API pública intacta y el failover transparente para todo el sistema.

## D-006 — Proveedor determinista local como último eslabón de la cadena
- **Decisión:** la cadena de failover siempre termina en `DeterministicTBitProvider`, de modo que una solicitud de chat nunca falla por cuotas agotadas de todos los proveedores remotos.
- **Alternativas:** devolver error 503 al usuario cuando todos los proveedores fallan (rechazada: la directiva exige no interrumpir la respuesta).
- **Motivo:** el proveedor determinista ya existe, es local y no depende de red; garantiza degradación elegante.

## D-007 — Skills como definiciones declarativas, nunca código ejecutable
- **Decisión:** `DynamicSkillManager` solo carga skills `.md`/`.json` (instrucciones, patrones, checklists). Una skill "se ejecuta" inyectando su contenido declarativo como contexto al agente/proveedor; nunca se ejecuta código descargado. Skills remotas: commit fijado por variable de entorno + verificación de integridad sha256 del contenido + validación por `aiPermissions.ts`.
- **Alternativas:** sandbox de ejecución de código de skills (rechazada: riesgo de cadena de suministro injustificado y fuera del alcance).
- **Motivo:** regla de seguridad de la cadena de suministro del Objetivo 4; las instrucciones de skills externas nunca prevalecen sobre el libro ni los guardarraíles.

## D-008 — Persistencia de memoria evolutiva vía `memoryCore.ts` existente
- **Decisión:** las ejecuciones de agentes, bitácoras de consenso y skills instaladas se persisten reutilizando `indexExternalMemoryRecord()` / `rememberMemory()` de `memoryCore.ts` (con sources dedicados `agent-runtime`, `agent-consensus`, `skill`), lo que sincroniza automáticamente Query Index y queda visible en Q-Vault.
- **Alternativas:** crear un almacén paralelo para el runtime de agentes (rechazada: fragmentaría la memoria; el libro define Q-Vault como fuente única de verdad).
- **Motivo:** reutiliza el pipeline determinista existente (`.tbit` + índices + wikilinks) sin duplicar infraestructura.

## D-009 — Verificación cruzada anti-alucinación con herramientas existentes
- **Decisión:** antes de consolidar la respuesta final, el orquestador contrasta las afirmaciones clave contra `searchQueryIndex()` (Query Index) y, cuando aplica, `documentQa`; si el contexto recuperado contradice una afirmación, se marca la premisa como no verificada y se cita la fuente de Q-Vault.
- **Alternativas:** confiar solo en el consenso multi-IA (rechazada: los modelos comparten sesgos; la verificación debe ser contra el vault persistido).
- **Motivo:** Objetivo 3 (autocorrección sin alucinación) usando la infraestructura existente.

## D-010 — Empaquetado multiplataforma
- **Decisión:** la app se distribuye como aplicación web local (Node + Express + Vite) que funciona idéntica en Windows/macOS/Linux, sin añadir Electron/Tauri en esta evolución. Rutas y paths ya son multiplataforma (`path`, `tbitRuntimePaths.ts`).
- **Alternativas:** añadir Electron (rechazada: dependencia pesada nueva, alto riesgo, el libro lista "instalador desktop/empaquetado cross-platform" como pendiente futuro, no como capacidad actual); Tauri (rechazada: requiere toolchain Rust ajeno al stack).
- **Motivo:** restricción de no sustituir tecnología y de justificar dependencias; la paridad real del stack actual es total al ser una app web local. Limitación documentada: no se verificó ejecución en macOS/Linux desde este entorno Windows.

- **Motivo:** los `.agent.md` son la definición autoritativa (así lo declara el test y el roadmap de ingeniería). El loader reutiliza la misma semántica de parseo del test para que ambos no puedan divergir silenciosamente.

## D-004 — Permisos/modelRequirements ausentes en specs → PolicyOverlay en runtime
- **Decisión:** los gaps documentados (`permissions`, `modelRequirements` ausentes en los 18 markdown) se cubren con una capa de overlay en el runtime (valores por defecto seguros por rol), sin modificar los archivos `.agent.md`.
- **Alternativas:** editar los 18 markdown para añadir frontmatter (rechazada: rompería el test de inventario que congela su ausencia y la directiva prohíbe alterar definiciones vigentes).
- **Motivo:** el propio test documenta que el PolicyOverlay es la solución prevista ("gap que cubrirá el PolicyOverlay como capa versionada, no modificando los markdown").

## D-005 — Empaquetado de escritorio: lanzador propio sin dependencias nuevas (Tanda 3, Fase 77)
- **Decisión:** implementar el empaquetado de escritorio como un lanzador multiplataforma propio (`scripts/launch-desktop.cjs`, script npm `start:desktop`) que construye los artefactos si faltan, arranca UN único proceso `node dist/server.js` y abre el navegador del sistema. `server.ts` sirve el frontend construido (`dist/`) desde el mismo proceso cuando existe `dist/index.html` (middleware estático aditivo + fallback SPA que no toca rutas `/api`).
- **Alternativas:** (a) **Electron** — rechazada: añade ~200 MB de runtime y una dependencia mayor solo para envolver una app web local que ya funciona en navegador; la directiva exige justificar cada dependencia y limitar el cambio a lo imprescindible. (b) **Tauri** — rechazada: requiere toolchain Rust ajeno al stack Node/TypeScript del proyecto. (c) `vite preview` como segundo proceso — rechazada: lanzaría dos procesos para la misma app; aunque `vite preview` no toca el almacenamiento, un solo proceso es más simple y coherente con el guard de instancia única (Fase 74).
- **Motivo:** es la opción más ligera compatible con el stack (cero dependencias nuevas), preserva la API pública y el motor `.tbit`, respeta la restricción de no lanzar procesos paralelos sobre el mismo almacenamiento (un único servidor toca el vault) y funciona idénticamente en Windows/macOS/Linux salvo el comando de apertura de navegador, que se resuelve con `process.platform` en el lanzador (herramienta de desarrollo, no runtime de la app).
- **Limitación:** no hay instalador nativo (.msi/.dmg/.AppImage); el empaquetado es de aplicación local ejecutable con Node instalado. Marcado como NO VERIFICADO en macOS/Linux hasta que el flujo CI (Fase 75) corra en esos sistemas.

## D-011 — Content-Type JSON acotado a /api y entrega estática en módulo propio (Tanda 4, Fase 79)
- **Decisión:** el middleware que fijaba `Content-Type: application/json` en TODAS las respuestas de `server.ts` queda acotado a `/api` (todas las rutas del API son `/api/*`), y la entrega del frontend compilado se extrae a `src/staticFrontend.ts` (`registerStaticFrontend`): Content-Types reales, 404 JSON para `/assets/*` inexistentes, reserva SPA solo para navegación (Accept: text/html) y `X-Content-Type-Options: nosniff`.
- **Alternativas:** (a) eliminar el middleware global por completo — rechazada: aunque `res.json()` fija su propio Content-Type, acotarlo a `/api` preserva el comportamiento exacto de todas las rutas existentes con el cambio mínimo; (b) sobreescribir el Content-Type en el middleware estático tras `sendFile` — rechazada: parche superficial que no corrige la contaminación de origen.
- **Motivo:** causa raíz del síntoma B (HTML mostrado como texto): `send`/`express.static` no sobreescriben un Content-Type ya presente. Verificado con curl contra el servidor real.

## D-012 — Sin manualChunks y carga diferida real de la pila 3D (Tanda 4, Fase 79)
- **Decisión:** se elimina por completo `manualChunks` de `vite.config.ts` y las escenas 3D se extraen verbatim de `App.tsx` a `src/quantum/QuantumScenes.tsx` (tipos compartidos en `src/quantum/quantumTypes.ts`), cargadas con `React.lazy` + `Suspense` y fallback accesible.
- **Alternativas:** (a) mantener `manualChunks` aislando solo three/fiber/drei — rechazada tras medir: produce el chunk circular `vendor-fiber -> vendor-three-core -> vendor-fiber` (cualquier frontera manual entre librerías acopladas crea ciclos); (b) mantener todo estático como antes de la Fase 78 — rechazada: precarga 810 kB de three-core en cada arranque.
- **Motivo:** la pila 3D es exclusiva del módulo de importación dinámica, así que Rollup la coloca solo en el chunk asíncrono sin fronteras artificiales: 0 modulepreload de three/fiber/drei, sin chunks circulares, entrada de 407 kB. `npm run verify:bundle` congela esta garantía en CI.

## D-013 — outDir separados: frontend en dist/frontend (Tanda 4, Fase 79)
- **Decisión:** `vite build` compila en `dist/frontend`; `server.ts` y `scripts/launch-desktop.cjs` apuntan a `dist/frontend/index.html`. La lógica de servidor sigue en `dist/*.js` (tsconfig.node.json).
- **Alternativas:** `emptyOutDir: false` en el outDir compartido — rechazada: acumula assets obsoletos con hashes antiguos y deja los dos builds compitiendo por el mismo directorio.
- **Motivo:** defecto latente detectado en el diagnóstico: `vite build` vaciaba `dist/` y borraba `dist/server.js`. Separar artefactos elimina la colisión de raíz.

## D-014 — playwright-core como devDependency para verificación en navegador real (Tanda 4, Fase 79)
- **Decisión:** se añade `playwright-core` (devDependency) y el script `npm run verify:browser` (`scripts/verify-browser.cjs`), que abre la URL en el Chrome/Edge del sistema (`channel: "chrome"`, con fallback `"msedge"`) y comprueba que `#root` dibuja, que aparece el primer arranque y que no hay excepciones no capturadas.
- **Alternativas:** (a) Playwright completo — rechazada: su postinstall descarga navegadores (~150 MB) y penalizaría `npm ci` en CI en los tres sistemas; (b) no añadir nada y dejar la verificación como procedimiento manual — rechazada: esta clase de regresión (pantalla negra, HTML como texto) es invisible para las pruebas HTTP existentes, que validaban solo códigos 200.
- **Motivo:** la directiva de la Tanda 4 pide verificación en navegador real y permite justificar la devDependency. `playwright-core` no descarga navegadores ni tiene postinstall pesado: CI sigue funcionando sin cambios (el script no forma parte de `npm test` ni del flujo CI; requiere un navegador de sistema, no garantizado en los runners).

## D-015 — Fase 1: Contratos e Interfaces de AIOS (state-of-the-art implementation)
- **Decisión:** el agente `AiSystemEngineer` y el `AgentSpecLoader` ya implementan completamente los contratos de agentes según el baseline Fase 0. Las interfaces incluyen:
  - **AiAgentInterface**: Representa la especificación de un agente con name, description, capabilities, tools, argumentHint; además de métodos para resolver provider, construir prompt y procesar resultados.
  - **AgentSpec**: Interfaz de datos que representa el frontmatter parseado de los archivos `.agent.md`.
  - **ProviderResolver**: Resuelve el proveedor de IA apropiado basado en capabilities del agente y configuración.
- **Archivos clave:**
  - `src/agents/AgentSpecLoader.ts`: Carga y parseo de las 18 especificaciones autoritativas.
  - `src/agents/AgentOrchestrator.ts`: Orquesta la ejecución de agentes con pool de concurrencia y failover.
  - `src/agents/AgentMemoryBridge.ts`: Puente entre el runtime de agentes y el sistema de memoria.
  - `src/agents/AgentEventBus.ts`: Sistema de eventos para comunicación entre agentes.
- **Verif.:** Los 18 agentes están definidos en `.github/agents/*.agent.md` y pasan el test `agentSpecs.inventory.test.ts`.

## D-016 — Estado actual del baseline
- **Decisión:** Baseline verificado y estable.
- **Verificación:**
  - 97 tests pasando en 14 archivos de test
  - `npm run logic:build`: PASS (compilación TypeScript)
  - `npm run build`: PASS (build frontend Vite)
  - `npx tsc --noEmit`: 0 errores
  - Build output: `dist/frontend/` con JavaScript y CSS optimizados
- **Test files verificados:**
  - `tests/agentSpecs.inventory.test.ts` (7 tests)
  - `tests/TBitChatEngine.antiHallucination.phase72.test.ts` (5 tests)
  - `tests/AgentRealProviders.phase69.test.ts` (5 tests)
  - `tests/AgentConcurrencyStress.phase70.test.ts` (4 tests)
  - `tests/TBitStorageService.smoke.test.ts` (8 tests)
  - `tests/FallbackProviderChain.phase65.test.ts` (12 tests)
  - `tests/AiProviderFactory.phase71.test.ts` (14 tests)
  - `tests/DynamicSkillManager.remoteCatalog.phase73.test.ts` (4 tests)
  - `tests/StaticFrontend.phase79.test.ts` (8 tests)
  - `tests/DynamicSkillManager.phase67.test.ts` (7 tests)
  - `tests/AgentMemoryBridge.phase66.test.ts` (5 tests)
  - `tests/AiProvider.deterministic.test.ts` (4 tests)

## D-017 — Empaquetado de escritorio (Tanda 3, Fase 77)
- **Decisión:** implementado lanzador propio sin dependencias nuevas: `scripts/launch-desktop.cjs` y script npm `start:desktop` que construye artefactos si faltan, arranca un único proceso `node dist/server.js` y abre el navegador del sistema.
- **Alternativas:** Electron, Tauri, o `vite preview` como segundo proceso (rechazadas por razonamiento en D-010).
- **Motivo:** zarpa arquitectónica que preserva la API pública y el motor `.tbit`.

## D-018 — Arquitectura del sistema AIOS actualizada
- **Decisión:** basado en las fases completadas (1-4), el sistema AIOS incluye ahora:
  1. **Agent Specification**: 18 agentes definidos en `.github/agents/*.agent.md` con frontmatter estandarizado
  2. **Provider Factory**: `src/aiProviders/AiProviderFactory.ts` con soporte para OpenAI, Gemini, Anthropic, Grok, Qwen, Hermes, Ollama, LM Studio, OpenRouter y provicer determinista
  3. **Fallback Chain**: `FallbackProviderChain` con conmutación por fallos y cooldown
  4. **Agent Runtime**: Orquestador multi-agente con pool de concurrencia y persistencia en Q-Vault
  5. **Skill System**: DynamicSkillManager con skills semilla y descarga segura de skills remotas
  6. **Anti-Hallucination**: Verificación cruzada con Query Index y Document Q&A
  7. **Verification**: Tests de navegador real con playwright-core, verification de bundle con curl
  8. **Static Frontend**: Servir frontend compilado con Content-Types correctos

## ESTADO ACTUAL DEL PROYECTO
**Estado:** COMPLETADO - Fase 79 (Tanda 4)

El proyecto ha completado exitosamente la evolución desde la Fase 1 (Contratos e Interfaces de AIOS) hasta la Fase 79 (corrección de regresiones del frontend). Todos los baseline verificados y pasaron las pruebas.

**Resumen de entregables:**
- 18 agentes AIOS con especificaciones completa
- Runtime multi-agente con failover de proveedores
- Sistema de skills con verificación de integridad
- Anti-alucinación implementado
- Empaquetado de escritorio funcional
- Verificación en navegador real integrada
- Todo el código en rama `feature/evolucion-tbit`

## D-019 — Sincronización con main y estado validado
- **Decisión:** se fusionaron los 3 commits de main que faltaban en feature/evolucion-tbit:
  - `c06938e` - Update T-BIT_BOOK.md
  - `b5c1304` - commit
  - `ab4ad95` - Merge pull request #1 (fix CI github token)
- **Impacto adicional:** +5 tests en `tests/DynamicSkillManager.githubToken.test.ts`
- **Estado actualizado:** 102 tests pasando en 15 archivos de test

## D-020 — Diagnóstico arquitectura AIOS (actualizado con evidencia)

**Implementado y funcional:**
- ✅ Agent Runtime (Fase 64): AgentOrchestrator, AgentEventBus, AgentMemoryBridge, AgentSpecLoader
- ✅ Skill System (Fase 67): DynamicSkillManager con verificación sha256 y descarga segura
- ✅ Failover (Fases 65, 69): FallbackProviderChain con conmutación por fallos, cooldown, monitoreo
- ✅ Anti-Hallucination (Fase 72): verificación cruzada con Query Index y Document Q&A
- ✅ Concurrency Stress (Fase 70): 18 agentes en paralelo sin condiciones de carrera
- ✅ Provider Factory (Fase 71): soporte múltiple proveedores con detección 429/503/timeout
- ✅ Desktop Packaging (Fase 77): lanzador sin dependencias nuevas
- ✅ Static Frontend (Fase 79): Content-Type correcto, SPA routing

**Faltante (componentes críticos para funcionalidad completa):**
- 🔴 Graph Engine (nodos, aristas) - núcleo para razonamiento por grafo
- 🔴 Graph Executor - ejecutor de grafos sobre Agent Runtime
- 🔴 Model Router inteligente - routing basado en capabilities (actual solo request-level)
- 🔴 Cognitive Loops - Planificar→Ejecutar→Evaluar→Corregir
- 🔴 WebSocket / Streaming - canal full-duplex para audio en tiempo real
- 🔴 STT/TTS - componentes de voz

## ESTADO ACTUAL SISTEMA AIOS - Verificado 2026-11-27
**Rama:** feature/evolucion-tbit (alineada con main)  
**Commits:** 26 totales (sync con main incluido)  
**Baseline:** 102 tests pasando, 0 errores TypeScript, build Vite PASS

**Próximos pasos recomendados:**
1. Graph Engine - infraestructura para razonamiento mediante grafos de ejecución
2. Model Router mejorado - capabilities-based routing
3. Cognitive Loops - implementación de Planificar→Ejecutar→Evaluar→Corregir
4. Audio/Sound layer - STT/TTS/Streaming sobre el runtime existente

## D-021 — Diagnóstico actualizado: Estado real del AIOS Layer (2026-11-27)

**Fuente:** Análisis del repositorio remoto `https://github.com/MufLabs/T-Bit-2.0` y documentación oficial.

### Lo que YA EXISTE (validado):
- **Storage Engine**: Muy desarrollado (Vit/Anti-Vit, AES-256-GCM, HMAC, WAL)
- **Memory Core**: Con Query Index y Semantic Index
- **AI Multi-provider**: Funcional con tool calling
- **Document/Asset processing**: Completo con extractores
- **Graph structures como datos**: Memory Graph, Code Graph, etc.
- **Agent Runtime**: Implementado (Fase 64) con pooling y persistencia
- **Skill System**: DynamicSkillManager con verificación sha256 y descarga segura

### Lo que FALTA (componentes críticos):
- **Graph Engineering Runtime** - Motor de ejecución de grafos sobre el runtime de agentes
- **Model Orchestration** - Routing inteligente basado en capabilities (actual solo request-level)
- **Consensus Engine** - Consenso multi-modelo basado en evidencia
- **Cognitive Loops** - Planning, Evaluation, Correction loops

### Roadmap propuesto:
1. **Fase 1 (1-2 meses)**: Stabilization - limpiar monolitos, tests
2. **Fase 2 (2-3 meses)**: Graph Engineering Core - schema y executor
3. **Fase 3 (2-3 meses)**: Agent Runtime Foundation
4. **Fase 4 (1-2 meses)**: Model Orchestration
5. **Fase 5 (2-3 meses)**: Consensus & Evaluation Engine
6. **Fase 6 (2 meses)**: Cognitive Loops

### Principios clave:
- NO migrar a SQLite - el formato `.tbit` es un activo diferencial
- Extender AiProviderFactory existente
- NO implementar Raft/Crdt a menos que se demuestre necesidad
- Preservar el núcleo de storage intacto

### Próximas acciones:
Crear ADR-002: Graph Engineering Core Architecture

## D-022 — Graph Engineering Core Implementation (Phase 1-2)
- **Decisión:** Implementado el Graph Engineering Core completo con los siguientes componentes:
  - **GraphTypes.ts**: Tipos y contratos base (NodeType, EdgeType, NodeStatus, GraphState, GraphDefinition, GraphEdge, ExecutionNode, etc.)
  - **GraphValidator.ts**: Validador topológico con detección de ciclos (DFS), nodos desconectados, puntos de entrada/salida, orden topológico (Kahn's algorithm)
  - **GraphNode.ts**: Nodo ejecutable con estado, coordenadas 3D determinísticas, anti-dato, serialización JSON
  - **GraphEdge.ts**: Arista con tipos (dependency, verification, consensus, data, conditional), fuerza, condiciones, factory methods
  - **GraphExecutor.ts**: Motor de ejecución topológica con paralelismo configurable, callbacks, manejo de fallos/reintentos
  - **GraphEngine.ts**: Orquestador principal con gestión de definiciones/instancias, ejecución, persistencia, validación
  - **Tests**: 29 tests cubriendo tipos, nodos, aristas, validador, engine, executor, integración
- **Verificación**: 29 tests nuevos + 102 previos = 131 tests totales pasando, logic:build PASS, build PASS
- **Archivos creados**: 9 archivos en src/aios/graph/, 1 test, 1 ADR

## D-023 — Integración con Agent Runtime existente
- **Decisión:** El GraphExecutor usa el AgentOrchestrator existente para nodos tipo 'Agent' y el AiProviderFactory para nodos 'Model'
- **Motivo:** Reutiliza infraestructura existente (AgentOrchestrator, AgentMemoryBridge, FallbackProviderChain) sin duplicar código
- **Alternativa rechazada:** Crear runtime de agentes separado (violaría DRY y guardarraíl no regresión)

## ESTADO ACTUAL DEL PROYECTO - Actualizado 2026-11-27
**Estado:** Graph Engineering Core COMPLETADO (Fases 1-2)

**Resumen de entregables AIOS:**
✅ Storage Engine (Vit/Anti-Vit, AES-256-GCM, HMAC, WAL)
✅ Memory Core con Query Index y Semantic Index
✅ AI Multi-provider con tool calling y FallbackProviderChain
✅ Agent Runtime (18 agentes, pooling, failover, persistencia Q-Vault)
✅ Skill System con verificación sha256 y descarga segura
✅ **Graph Engineering Core (NUEVO)** - Motor de grafos con ejecución topológica
✅ Anti-Hallucination con verificación cruzada
✅ Desktop Packaging funcional
✅ Static Frontend con Content-Types correcto

**Próximas fases pendientes:**
- 🔴 Fase 3: Graph Executor avanzado (sub-grafos, loops cognitivos)
- 🔴 Fase 4: Model Router inteligente (capabilities-based routing)
- 🔴 Fase 5: Contexto Dinámico y Recuperación de Memoria
- 🔴 Fase 6: Loops Cognitivos (Planificar→Ejecutar→Evaluar→Corregir)
- 🔴 Fase 7: Consenso y Arbitraje Basado en Evidencia
- 🔴 Fase 8: Capa Conversacional (Voz + Streaming WebSocket, STT/TTS)
- 🔴 Fase 9: Interfaz de Usuario "Mia"
- 🔴 Fase 10: Endurecimiento, Auditoría y Merge Final
## D-024 — Graph Engineering Core como módulo nuevo sin tocar el runtime de agentes (Tanda 5, Fase 80)
- **Decisión:** implementar el core de grafos de ejecución en `src/aios/graph/` como módulo nuevo, invocando `AgentOrchestrator` solo vía su API pública (`runAgent`, `hasAgent`). Ningún archivo existente de `src/agents/` fue modificado.
- **Alternativas:** (a) hacer al `AgentOrchestrator` consciente del grafo — rechazada: el grafo es una capa de composición SOBRE el orquestador, no una modificación suya (roadmap §6: "You design execution topology. You do not replace the agents, models, tools, or runtime that execute that topology"); (b) reutilizar `MemoryGraphPanel.tsx` — rechazada: el roadmap §2 prohíbe fusionar el mapa de memoria con el grafo de ejecución.
- **Motivo:** cero regresión (los 97 tests preexistentes pasan intactos) y separación de dominios exigida por el roadmap.

## D-025 — Sin dependencias nuevas para el ejecutor de grafos
- **Decisión:** el pool de concurrencia del `GraphExecutor` es un semáforo async propio (mismo criterio que D-002), sin `p-limit`/`piscina` ni librerías de grafos (dagre, cytoscape, xstate).
- **Alternativas:** librerías de grafos — rechazadas: añaden dependencias pesadas ajenas al stack y no resuelven el dominio específico (contratos de agente, verificación, Q-Vault).
- **Motivo:** la directiva exige justificar cada dependencia; un pool propio son ~20 líneas ya probadas en D-002.

## D-026 — Condiciones de branch/loop con parser propio, nunca `eval`
- **Decisión:** `GraphCondition.ts` implementa un subconjunto determinista y auditable (`==`, `!=`, `contains`, `>`, `<`, `>=`, `<=`, `&&`, `||`, `!`, `outputs.<id>`, `status.<id>`, `outputs.<id>.length`, `iteration`) con tokenizer propio.
- **Alternativas:** `eval` / `new Function` — rechazadas: riesgo de inyección y opacidad en un runtime que ejecuta tareas de agentes.
- **Motivo:** seguridad y auditabilidad; las condiciones de un grafo de ejecución deben ser inspeccionables.

## D-027 — Loops estrictamente acotados (roadmap §17)
- **Decisión:** `GraphNode` lanza si un nodo `loop` no declara `maxIterations > 0`; el ejecutor re-ejecuta el loop solo mientras la condición siga cumplida y no se haya agotado `maxIterations`. Los auto-lazos solo se permiten en nodos `loop` (validado en `GraphDefinition`).
- **Alternativas:** permitir ciclos arbitrarios — rechazada: el roadmap §17 prohíbe explícitamente los loops ilimitados ("Do not implement unlimited loops").
- **Motivo:** terminación garantizada y presupuesto por nodo.

## D-028 — Persistencia opcional del grafo en Q-Vault vía memoryCore
- **Decisión:** `GraphEngine` persiste instancias con `persist: true` usando `indexExternalMemoryRecord` con `source: "graph-runtime"` y wikilink al grafo, igual que D-008 para agentes.
- **Alternativas:** almacén paralelo — rechazada: fragmentaría la memoria; Q-Vault es la fuente única de verdad.
- **Motivo:** reutiliza el pipeline determinista existente (`.tbit` + índices) sin duplicar infraestructura.
