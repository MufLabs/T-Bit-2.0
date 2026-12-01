# ADR-001 — Graph Engineering Core (Fases 1–3)

- **Estado:** aceptada
- **Fecha:** 2026-11-30
- **Fase:** 80 (Tanda 5)
- **Rama:** `feature/evolucion-tbit`
- **Decisiones relacionadas:** D-024, D-025, D-026, D-027, D-028

## Contexto

El roadmap de ingeniería (`engineering/Ai_evolution_roadmap.md` §14–§18)
exige un runtime de Graph Engineering distinto del mapa de memoria
(MemoryGraph / Q-Vault 2D/3D). El repositorio no contenía ninguna
implementación previa del runtime de grafos de ejecución. El Graph Engineering
Agent (`.github/agents/GraphEngineeringAgent.agent.md`) ya existe y es
autoritativo como especificación del dominio; este ADR cubre la
implementación del core ejecutable, no del agente.

## Decisión

Se implementa el Graph Engineering Core en `src/aios/graph/` con los
siguientes módulos, sin dependencias nuevas y sobre el runtime de agentes
existente (`src/agents/AgentOrchestrator`):

| Módulo | Responsabilidad |
| --- | --- |
| `GraphTypes.ts` | Tipos base: `NodeType` (12), `EdgeType` (5), `NodeStatus` (7), `RetryPolicy`, `ExecutionBudget`, `NodeContract`. |
| `GraphNode.ts` | Nodo con contrato de entrada/salida, presupuesto, retry, coords 3D y serialización JSON. |
| `GraphEdge.ts` | Arista tipada. Auto-lazos solo permitidos en nodos `loop` (validado por `GraphDefinition`). |
| `GraphDefinition.ts` | Composición inmutable del grafo. Valida unicidad de ids y auto-lazos. |
| `GraphValidator.ts` | Validación topológica: ciclos DFS, orden topológico de Kahn, detección de aristas falsas (§16) y contratos branch/merge. |
| `GraphCondition.ts` | Evaluador determinista de condiciones (sin `eval`). Soporta `==`, `!=`, `contains`, `>`, `<`, `>=`, `<=`, `&&`, `\|\|`, `!`, `outputs.<id>`, `status.<id>`, `outputs.<id>.length`, `iteration`. |
| `GraphExecutor.ts` | Ejecutor: planificación topológica con pool propio de concurrencia (sin dependencias), branch/merge condicional, sub-grafos anidados, loops cognitivos acotados, retry con backoff y presupuestos por nodo. |
| `GraphEngine.ts` | Orquestador: registro de definiciones y sub-grafos, instancias de ejecución, persistencia opcional en Q-Vault, integración con `AgentOrchestrator`. |

### Fases cubiertas

- **Fase 1 — Núcleo de grafos:** tipos, nodos, aristas, definiciones, validador.
- **Fase 2 — Ejecutor básico:** planificación topológica, paralelismo acotado,
  retry, timeout, propagación de errores y omisión de dependientes.
- **Fase 3 — Ejecutor avanzado:** branch/merge condicional, sub-grafos
  (`addSubGraph`/`executeSubGraph`), loops cognitivos acotados con
  `maxIterations` obligatorio (§17), integración con `AgentOrchestrator`.

## Alternativas consideradas

1. **Usar una librería de grafos (dagre, cytoscape, xstate).**
   Rechazada: añade dependencias pesadas ajenas al stack y no resuelve el
   dominio específico (contratos de agente, anti-alucinación, Q-Vault).

2. **Reutilizar el MemoryGraph existente (`src/components/MemoryGraphPanel.tsx`).**
   Rechazada: el roadmap §2 prohíbe explícitamente fusionar el mapa de memoria
   con el grafo de ejecución ("They are NOT the Graph Engineering execution
   graph. Do not merge these concepts.").

3. **`eval` o `new Function` para las condiciones de branch/loop.**
   Rechazada: riesgo de inyección y opacidad. Se implementa un parser propio
   de subconjunto auditable.

4. **Modificar `AgentOrchestrator` para que sea consciente del grafo.**
   Rechazada: el grafo es una capa de composición SOBRE el orquestador. El
   orquestador se invoca vía su API pública (`runAgent`, `hasAgent`) sin
   modificaciones, preservando los 97 tests preexistentes.

## Consecuencias

- **129 tests pasando** (97 base + 32 nuevos en `tests/GraphEngine.test.ts`).
- `npm run logic:build` PASS; `npx tsc --noEmit` 0 errores; `npm run build` PASS.
- Ninguna dependencia nueva.
- Cero cambios en código funcional preexistente (excepto `tsconfig.node.json`
  para incluir los nuevos módulos en el build de lógica).
- El runtime de grafos NO sustituye al `AgentOrchestrator`: lo orquesta.
- Los loops son estrictamente acotados (`maxIterations` validado en
  `GraphNode` constructor y verificado por el ejecutor).
- La persistencia en Q-Vault es opcional (`persist: true`) y usa
  `indexExternalMemoryRecord` con `source: "graph-runtime"`.

## Limitaciones

- Los sub-grafos reciben el contexto del padre por inyección de texto en la
  tarea del primer nodo ejecutable; no hay paso estructurado de contratos
  entre grafos (pendiente para Fase 5 — Contexto Dinámico).
- El nodo `merge` propaga la salida de su predecesor aunque la rama esté
  inactiva cuando es la única entrada; un merge con múltiples ramas sí se
  omite si todas están inactivas.
- No hay Model Router inteligente (Fase 4), ni consenso basado en evidencia
  (Fase 7), ni UI de visualización de trazas (Fase 9).
