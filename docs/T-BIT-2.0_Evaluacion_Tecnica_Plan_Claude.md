# T-BIT 2.0 --- Evaluación técnica integral y plan de implementación para Claude

**Repositorio:** https://github.com/MufLabs/T-Bit-2.0\
**Rama evaluada:** `feature/evolucion-tbit`\
**Rama de comparación:** `main`\
**Fecha de referencia de la evaluación:** 28 de noviembre de 2026\
**Propósito:** entregar a Claude una evaluación técnica consolidada, con
hallazgos, estado de implementación, brechas, restricciones
arquitectónicas, prioridades y criterios verificables para continuar la
evolución del subsistema de IA.

------------------------------------------------------------------------

## 1. Instrucciones de uso para Claude

Este documento es el contexto de trabajo y la evaluación de referencia.
Antes de modificar código:

1.  Inspeccionar el estado actual del repositorio y confirmar la rama
    activa, el commit HEAD y el estado del árbol de trabajo.
2.  Leer `docs/T-BIT_BOOK.md` completo y contrastarlo con el código
    actual.
3.  Leer los documentos de arquitectura, roadmap, decisiones, estado del
    proyecto, informes de baseline y workflows enumerados en este
    documento.
4.  Verificar cada hallazgo contra el código vigente. La evaluación
    describe el estado observado durante la auditoría del 28 de
    noviembre de 2026; no debe asumirse que todos los detalles siguen
    vigentes.
5.  Identificar diferencias entre esta evaluación, la documentación y la
    implementación real. Registrar contradicciones antes de proponer
    cambios.
6.  Elaborar un plan de implementación incremental, con dependencias,
    archivos afectados, riesgos, pruebas y criterios de aceptación.
7.  No iniciar cambios destructivos ni reescrituras. Implementar
    únicamente después de presentar el plan y comprobar que respeta las
    restricciones de este documento.
8.  Actualizar `docs/T-BIT_BOOK.md` después de cada cambio funcional o
    arquitectónico.
9.  Mantener trazabilidad entre requisito, decisión, modificación,
    prueba y resultado.

**Regla principal:** el proyecto ya funciona. El objetivo es evolucionar
el subsistema de IA, no reconstruir T-BIT ni reemplazar su arquitectura
existente.

------------------------------------------------------------------------

## 2. Resumen ejecutivo

La rama `feature/evolucion-tbit` contiene una evolución considerable del
subsistema de IA: runtime multiagente, carga de perfiles de agentes,
orquestación paralela, bus de eventos, integración con memoria
persistente, cadena de fallback de proveedores, gestión de skills, panel
de runtime, controles de concurrencia, verificaciones de respuestas,
pruebas automatizadas y trabajo de compatibilidad multiplataforma.

La auditoría encontró una base funcional relevante, pero también una
diferencia entre la infraestructura multiagente existente y un sistema
completo de Graph Engineering. Existe un perfil de agente denominado
`Graph Engineering Agent`, y el orquestador puede ejecutar agentes en
paralelo y sintetizar resultados; sin embargo, no se identificó un motor
general de ejecución de grafos/DAG que modele explícitamente nodos,
aristas, dependencias, condiciones, ramas, checkpoints, reintentos,
recuperación y reanudación.

La siguiente etapa no debería consistir en crear más agentes. La
prioridad es consolidar los contratos y la gobernanza del runtime
existente, e implementar un Graph Engineering Runtime como capacidad
adicional, independiente del grafo visual de memoria y sin sustituir
`AgentOrchestrator`.

La estimación técnica orientativa comunicada en la evaluación fue de
**65--70 % de madurez global**. No es una medición formal de cobertura,
calidad ni completitud; es una valoración cualitativa por dominios
basada en los archivos y evidencias inspeccionados.

### Veredicto

-   La infraestructura de IA existente constituye una base sustancial
    para continuar.
-   El runtime multiagente y multi-modelo está parcialmente implementado
    y cuenta con pruebas relevantes.
-   La gobernanza de ejecución, el consenso estructurado, la
    observabilidad integral y el enrutamiento inteligente todavía
    requieren consolidación.
-   Graph Engineering es la brecha arquitectónica más importante.
-   El grafo de ejecución debe mantenerse separado del grafo visual de
    memoria.
-   La arquitectura de almacenamiento y las visualizaciones existentes
    quedan fuera del alcance de esta evolución.

------------------------------------------------------------------------

## 3. Alcance y límites de la auditoría

### 3.1 Alcance revisado

La auditoría incluyó:

-   Inventario recursivo del árbol de la rama evaluada: **267
    entradas**.
-   Comparación de `feature/evolucion-tbit` con `main`.
-   Revisión de documentación principal y de evolución.
-   Revisión de perfiles de agentes en `.github/agents/`.
-   Revisión de workflows y estándares de ingeniería.
-   Inspección de archivos críticos del runtime, proveedores, skills,
    servidor y pruebas.
-   Revisión de la configuración de CI multiplataforma.
-   Contraste de la documentación con la arquitectura y el código
    disponible.

### 3.2 Archivos y áreas revisados

Entre los elementos examinados se incluyeron:

-   `docs/T-BIT_BOOK.md`
-   `engineering/Ai_evolution_roadmap.md`
-   `engineering/reports/AI-EVOLUTION-BASELINE.md`
-   `INFORME_EVOLUCION.md`
-   `PLAN_EVOLUCION.md`
-   `DECISIONES_EVOLUCION.md`
-   `PROJECT_STATE.MD`
-   `engineering/reports/PHASE-0-AGENT-INVENTORY.md`
-   `engineering/workflows/`
-   `.github/agents/`
-   `.github/instructions/`
-   `.github/standards/`
-   `.github/templates/`
-   `package.json`
-   `AgentOrchestrator.ts`
-   `AgentSpecLoader.ts`
-   `AgentMemoryBridge.ts`
-   `AgentEventBus.ts`
-   `TBitChatEngine.ts`
-   `AiProviderFactory.ts`
-   `FallbackProviderChain.ts`
-   `DynamicSkillManager.ts`
-   `server.ts`
-   pruebas automatizadas y workflow de CI.

Los nombres anteriores representan los elementos relevantes
inspeccionados; Claude debe confirmar sus rutas exactas y estado actual
antes de utilizarlos.

### 3.3 Límites de evidencia

-   Se inspeccionó el inventario del árbol completo, pero **no se leyó
    línea por línea cada uno de los 267 elementos**.
-   No se ejecutó el proyecto en un entorno local durante esa auditoría.
-   Los resultados de pruebas descritos más adelante proceden de la
    documentación/evidencias encontradas en el repositorio, no de una
    nueva ejecución independiente en esta sesión.
-   La existencia de una configuración de CI no demuestra por sí sola
    que el último workflow haya pasado. El estado actual de GitHub
    Actions debe verificarse.
-   La existencia de una configuración de proveedor o endpoint no
    demuestra que haya credenciales válidas ni que un modelo real esté
    operativo.
-   La evaluación es una fotografía del repositorio consultado el 28 de
    noviembre de 2026. Los cambios posteriores deben comprobarse.

Claude debe conservar estas distinciones y no convertir resultados
documentados en afirmaciones de pruebas recién ejecutadas.

------------------------------------------------------------------------

## 4. Estado de ramas y actividad del repositorio

### 4.1 Referencias observadas

-   HEAD de `feature/evolucion-tbit`:\
    `19f2778cde9b901d7b38250d0fc24967944c38a9`
-   Fecha asociada al HEAD de la rama feature: 10 de noviembre de 2026.
-   HEAD de `main`:\
    `16ba6e9bd44b2a4c575d5e3daf2b956f787d084c`
-   Fecha asociada al HEAD de `main`: 27 de noviembre de 2026.

### 4.2 Comparación

En el momento de la consulta:

-   `main` estaba **4 commits por delante** de `feature/evolucion-tbit`.
-   La rama feature estaba **0 commits por delante** de `main`.
-   `feature/evolucion-tbit` era ancestro directo de `main`.
-   No se encontraron commits en `feature/evolucion-tbit` desde el 18
    hasta el 28 de noviembre de 2026.
-   `main` sí registraba actividad hasta el 27 de noviembre.

### 4.3 Implicación

La rama feature evaluada no era la referencia más reciente del
repositorio. Antes de implementar:

1.  Confirmar si `main` continúa siendo la rama de integración/canónica.
2.  Revisar los cuatro commits que separaban ambas ramas.
3.  Identificar cuáles ya fueron incorporados y si contienen
    correcciones que deban formar parte de la base de trabajo.
4.  Evitar desarrollar sobre una rama desactualizada sin decisión
    explícita.
5.  Crear un baseline reproducible del estado que se vaya a modificar.

No hacer merge, rebase ni cambio de rama automáticamente sin verificar
el estado local y la estrategia de trabajo autorizada.

### 4.4 Cambios recientes identificados en `main`

La revisión de los cambios posteriores a la rama feature señaló áreas
como:

-   Corrección de autenticación GitHub mediante `GITHUB_TOKEN` en
    consultas de skills.
-   Diagnóstico de errores HTTP y control del envío del token en
    `DynamicSkillManager`.
-   Actualización de `docs/T-BIT_BOOK.md`.
-   Workflow de ingeniería MUF Labs con 18 perfiles y 14 conectores.
-   Diagrama SVG y documentación del ciclo de ingeniería.

El resumen de la consulta no conserva el detalle íntegro de cada uno de
los cuatro commits. Claude debe inspeccionar sus diffs y mensajes reales
antes de atribuirles archivos o comportamientos concretos.

------------------------------------------------------------------------

## 5. Documentación y consistencia documental

### 5.1 Documentos principales

La documentación revisada ofrece una base para comprender el objetivo de
evolución, las fases, las decisiones, el inventario de agentes, el
estado del proyecto y los flujos de ingeniería.

El archivo de referencia funcional/documental del producto es:

`docs/T-BIT_BOOK.md`

Debe mantenerse como documentación principal y actualizarse después de
cada cambio.

### 5.2 Roadmap y baseline

-   El roadmap observado estaba en
    `engineering/Ai_evolution_roadmap.md`. Respetar el uso real de
    mayúsculas/minúsculas del path.
-   El baseline `engineering/reports/AI-EVOLUTION-BASELINE.md` debe
    tratarse como referencia histórica, no como prueba automática del
    estado actual.
-   Los documentos `INFORME_EVOLUCION.md`, `PLAN_EVOLUCION.md`,
    `DECISIONES_EVOLUCION.md` y `PROJECT_STATE.MD` deben contrastarse
    con el código y con `main`.

### 5.3 Workflows de ingeniería

La documentación de workflow describe artefactos y contratos como:

-   ECR
-   ECP
-   ERP
-   EPR
-   Consensus Report
-   Consensus Specification
-   Implementation Report
-   Engineering Validation Report
-   C-01 a C-14

Estos elementos describen un modelo de proceso y contratos lógicos. La
auditoría no encontró evidencia suficiente para afirmar que todo el
ciclo constituya un sistema de transporte y workflow automatizado
completamente implementado. Claude debe separar claramente:

1.  Contratos documentados.
2.  Artefactos que se generan realmente.
3.  Validaciones ejecutadas por código.
4.  Pasos que todavía dependen de intervención manual.

### 5.4 Calidad documental

Se observaron problemas que requieren limpieza controlada:

-   Tres archivos de `.github/instructions/` estaban vacíos.
-   Varios archivos de `.github/standards/` y `.github/templates/`
    también estaban vacíos.
-   Algunos estándares diferentes compartían exactamente el mismo
    SHA/contenido, lo que indica duplicación.
-   El baseline histórico puede no representar el estado actual.
-   La documentación de `main` incluye añadidos que no estaban en la
    rama feature.

No eliminar ni fusionar archivos vacíos o duplicados sin comprobar
referencias, intención y dependencias. Primero generar un inventario con
ruta, tamaño, hash, referencias y función prevista; luego proponer
correcciones.

------------------------------------------------------------------------

## 6. Inventario de agentes

La auditoría constató la presencia de **18 archivos de perfiles
`.agent.md`** en `.github/agents/` y encontró el nuevo perfil
`GraphEngineeringAgent.agent.md`.

Los nombres de perfiles identificados durante la revisión incluyeron:

1.  Engineering Manager
2.  Context Engineer
3.  Chief Architect
4.  Graph Engineering Agent
5.  AI System Engineer
6.  Backend Engineering
7.  Database Integration Engineer
8.  DevOps Engineer
9.  Storage Engineer
10. Security Auditor
11. Performance Engineer
12. UI/UX Architect
13. Documentation Engineer
14. Consensus Agent
15. Developer Agent
16. Code Reviewer
17. Validation Engineer

**Nota de integridad:** el inventario narrativo conservado en el resumen
de auditoría contiene 17 nombres únicos, aunque la revisión del
repositorio registró 18 archivos/perfiles. No inventar el nombre del
perfil restante. Claude debe volver a listar los archivos reales de
`.github/agents/`, leer sus frontmatter y contenido, y producir el
inventario exacto de 18 perfiles con ruta, propósito, entradas, salidas,
herramientas, permisos y dependencias.

La evaluación anterior indicó que los contratos de frontmatter de los
perfiles habían sido verificados en una fase previa, pero Claude debe
repetir esa validación sobre la rama vigente.

### Resultado requerido

Crear una matriz de agentes que indique:

-   Nombre y archivo.
-   Responsabilidad.
-   Entradas y salidas esperadas.
-   Capacidades y herramientas declaradas.
-   Permisos efectivos.
-   Proveedor/modelos compatibles.
-   Agentes de los que depende.
-   Eventos que emite/consume.
-   Skills asociadas.
-   Pruebas existentes.
-   Estado: implementado, parcial, documental o pendiente.

La presencia de un archivo `.agent.md` no demuestra que el agente esté
conectado, ejecutable, autorizado ni probado de extremo a extremo.

------------------------------------------------------------------------

## 7. Arquitectura de IA observada

### 7.1 Runtime multiagente

Los componentes inspeccionados incluyen:

-   `AgentOrchestrator`
-   `AgentSpecLoader`
-   `AgentEventBus`
-   `AgentMemoryBridge`
-   `TBitChatEngine`

La arquitectura observada proporciona una base para:

-   Cargar especificaciones de agentes.
-   Ejecutar agentes individualmente o en paralelo.
-   Administrar concurrencia.
-   Aislar contexto de ejecución.
-   Compartir eventos.
-   Integrar memoria.
-   Realizar validación cruzada.
-   Sintetizar resultados.

El orquestador incluye un flujo de ejecución tipo swarm/fan-out y
posterior síntesis. Esto es útil para colaboración multiagente, pero no
equivale a un motor general de grafos de ejecución.

### 7.2 Proveedores y fallback

Los componentes relevantes incluyen:

-   `AiProviderFactory`
-   `FallbackProviderChain`

La cadena de fallback contempla proveedores y backends como:

-   OpenAI
-   Gemini
-   Claude
-   Grok/xAI
-   Qwen
-   Hermes
-   Ollama
-   LM Studio
-   proveedores compatibles con la API de OpenAI
-   motor determinista local.

Se documentaron mecanismos de fallback para situaciones como:

-   HTTP 429.
-   HTTP 5xx.
-   Timeout.
-   Fallos de red.
-   Cooldown.
-   Seguimiento de latencia.

La disponibilidad de adaptadores no demuestra que todos los proveedores
estén autenticados, configurados ni validados con modelos reales. Se
debe distinguir entre:

-   Adaptador implementado.
-   Configuración presente.
-   Credenciales disponibles.
-   Conectividad comprobada.
-   Llamada real exitosa.
-   Calidad de respuesta evaluada.

### 7.3 Memoria de agentes

`AgentMemoryBridge` integra el runtime con el sistema de memoria
persistente existente y con Q-Vault.

Se describieron operaciones de recuperación, persistencia y relaciones
tipo wikilink. Esta integración debe conservar las garantías de la
arquitectura actual de almacenamiento.

### 7.4 Gestión de skills

`DynamicSkillManager` contempla:

-   Catálogo de skills.
-   Instalación e indexación.
-   Hash SHA-256.
-   Repositorios externos.
-   Commits fijados.
-   Control de permisos.

Se identificó un catálogo de 8 skills en el manifiesto revisado.

Las skills externas deben considerarse contenido declarativo no
confiable. No deben ejecutar código arbitrario ni ampliar privilegios
por el mero hecho de haber sido descargadas o declaradas. Cualquier
capacidad ejecutable debe pasar por un mecanismo de autorización
explícito, validación y auditoría.

### 7.5 Interfaz de runtime

Se identificó `AgentRuntimePanel` como parte de la visualización/gestión
del runtime. La interfaz es evidencia de una superficie de operación, no
por sí sola de que todos los controles tengan enforcement en backend.

------------------------------------------------------------------------

## 8. Evolución por fases documentadas

La siguiente síntesis recoge las fases y resultados descritos en los
documentos inspeccionados. Claude debe verificar los identificadores y
la evidencia de cada fase en la documentación vigente.

### Fase 64 --- Runtime multiagente

Componentes y capacidades:

-   `AgentOrchestrator`
-   `AgentSpecLoader`
-   `AgentEventBus`
-   Pool de concurrencia.
-   Aislamiento de contexto.
-   Ejecuciones individuales y paralelas.
-   Validación cruzada.
-   Síntesis de resultados.

**Evaluación:** base funcional del runtime; falta formalizar contratos
completos de ejecución y gobernanza.

### Fase 65 --- Proveedores y fallback

-   `FallbackProviderChain`.
-   Integración de múltiples proveedores remotos y locales.
-   Fallback para 429, 5xx, timeout y errores de red.
-   Cooldown y seguimiento de latencia.

**Evaluación:** arquitectura multi-provider presente; no asumir
disponibilidad operativa de todos los modelos.

### Fase 66 --- Memoria de agentes

-   `AgentMemoryBridge`.
-   Integración con Q-Vault.
-   Recuperación y persistencia de memoria.
-   Relaciones tipo wikilink.

**Evaluación:** integración con memoria existente; mantener intacto el
subsistema de almacenamiento.

### Fase 67 y fase 73 --- Skills dinámicas

-   `DynamicSkillManager`.
-   Catálogo, instalación e indexación.
-   Hash SHA-256.
-   Repositorios externos.
-   Commits fijados.
-   Controles de permisos.

**Evaluación:** funcionalidad significativa; endurecer confianza,
permisos y ejecución segura.

### Fase 68 --- Panel de runtime

-   `AgentRuntimePanel`.

**Evaluación:** superficie de visualización/operación disponible;
verificar correspondencia entre controles visuales y controles reales
del backend.

### Fase 69 --- Pruebas multiagente y fallback

Se documentaron pruebas con un servidor OpenAI-compatible simulado:

-   18/18 agentes ejecutados con proveedor simulado.
-   18/18 agentes ejecutados con proveedor determinista.
-   Pruebas de escenarios 429, 503 y timeout.

**Interpretación correcta:** estas pruebas demuestran comportamiento
bajo proveedores simulados/deterministas, no que 18 modelos reales hayan
sido probados.

### Fase 70 --- Concurrencia e integridad del índice

Se documentaron:

-   `withIndexWriteLock`.
-   Pruebas de 18 agentes.
-   60 escrituras paralelas.
-   18 escritores sobre una misma clave.
-   27 escrituras físicas `.tbit`.
-   Comprobaciones de integridad del índice.

**Evaluación:** evidencia de trabajo específico para concurrencia. No
modificar el almacenamiento protegido para extender estas pruebas;
verificar que la implementación vigente mantiene las garantías
documentadas.

### Fase 71 --- Auditoría de proveedores

Se documentó una auditoría de proveedores Grok/Qwen, defaults y API.

**Evaluación:** revisar los resultados actuales y distinguir
configuración de conectividad real.

### Fase 72 --- Verificación de respuestas y anti-alucinación

Se documentaron:

-   Controles pre/post respuesta con Q-Vault.
-   Términos verificados y no verificados.
-   Persistencia selectiva.
-   Relaciones wikilink.

**Evaluación:** son mecanismos de mitigación, no una garantía matemática
de ausencia de alucinaciones. Deben existir pruebas de falsos positivos,
falsos negativos, citas/evidencias y comportamiento ante información
insuficiente.

### Fase 74 --- Auditoría multiplataforma

Se documentó trabajo para compatibilidad multiplataforma y prevención de
múltiples instancias del servidor.

### Fase 75 --- CI multiplataforma

Se identificó un workflow de CI multiplataforma para Windows, macOS y
Linux, con Node.js 20.

**Evaluación:** la configuración está presente; comprobar los últimos
resultados reales en GitHub Actions.

### Fase 76 --- Design system y accesibilidad

Se documentó trabajo de estados de UI, sistema visual y accesibilidad.

### Fase 77 --- Aplicación desktop standalone

Se documentó trabajo para una versión desktop standalone.

### Fase 78 --- Optimización de bundle y proveedores locales

Se documentaron división de bundles y soporte/carga de proveedores
locales.

### Fase 79 --- Correcciones frontend y carga diferida

Se documentaron:

-   Correcciones del frontend compilado.
-   `staticFrontend.ts`.
-   División de bundles.
-   Carga diferida de escenas 3D.
-   Resultados en Windows: 97/97 tests, TypeScript sin errores, build,
    HTTP y automatización de navegador.

**Interpretación correcta:** son resultados documentados en el
repositorio. No equivalen a una nueva ejecución independiente en esta
auditoría ni confirman el estado actual de CI.

------------------------------------------------------------------------

## 9. Graph Engineering: brecha principal

### 9.1 Lo que existe

-   Existe el perfil `GraphEngineeringAgent.agent.md`.
-   `AgentOrchestrator.runSwarm()` proporciona ejecución
    paralela/fan-out, validación y síntesis.
-   Existe un bus de eventos.
-   Existe un grafo visual de memoria y relaciones wikilink.
-   Hay documentación de procesos de ingeniería y contratos de consenso.

### 9.2 Lo que no se identificó como motor general

En el árbol y código revisados no se identificaron módulos generales
equivalentes a:

-   `GraphCore`
-   `AgentGraph`
-   `GraphExecutor`
-   `GraphScheduler`
-   `GraphValidator`
-   `GraphState`
-   `GraphCheckpoint`

La ausencia de esos nombres no prueba por sí sola que no exista
funcionalidad equivalente con otros nombres. Claude debe buscar
implementaciones equivalentes antes de proponer archivos nuevos.

### 9.3 Diferencia conceptual crítica

No confundir:

1.  **Grafo visual de memoria:** representa memoria persistente,
    archivos, relaciones y visualizaciones de usuario.
2.  **Grafo de ejecución de agentes:** representa tareas, dependencias,
    rutas, condiciones, ejecución, estado, errores y recuperación.

Son dominios distintos. El motor de ejecución no debe modificar ni
reutilizar indebidamente la lógica visual de memoria.

### 9.4 Capacidades esperadas del Graph Engineering Runtime

La evolución debería evaluar e implementar, de manera incremental:

-   Definición tipada de nodos y aristas.
-   DAG y validación topológica.
-   Dependencias entre tareas.
-   Ejecución secuencial y paralela.
-   Fan-out/fan-in.
-   Ramas condicionales.
-   Reglas de entrada y salida.
-   Tipos de nodo (agente, herramienta, validación, transformación,
    consenso, condición, síntesis).
-   Estado por nodo y por ejecución.
-   Contexto y artefactos de entrada/salida.
-   Reintentos con política limitada.
-   Timeouts y cancelación.
-   Checkpoints.
-   Recuperación y reanudación.
-   Detección y prevención de ciclos no permitidos.
-   Manejo de fallos parciales.
-   Trazabilidad de dependencias.
-   Persistencia del estado de ejecución usando interfaces compatibles,
    sin alterar la arquitectura de almacenamiento protegida.
-   Integración con `AgentOrchestrator` mediante adaptadores o
    interfaces, no mediante una reescritura.
-   Visualización propia del flujo de ejecución, sin modificar
    MemoryGraph ni mapas 2D/3D existentes.

### 9.5 Relación con el orquestador actual

El Graph Engineering Runtime debe ser una capacidad adicional:

-   Reutilizar el runtime multiagente cuando sea correcto.
-   Invocar agentes existentes mediante contratos definidos.
-   Delegar la ejecución de nodos/agentes al mecanismo ya probado.
-   No sustituir `AgentOrchestrator` sin evidencia técnica y una
    decisión explícita.
-   Evitar duplicar el pool de concurrencia, los proveedores, la memoria
    o el bus de eventos.
-   Separar el plan de ejecución del estado de memoria del usuario.

------------------------------------------------------------------------

## 10. Riesgos y debilidades técnicas identificadas

### 10.1 Clasificación de veredictos basada en palabras clave

Se identificó `classifyVerdict()` en `AgentOrchestrator.ts`, que
clasifica resultados mediante palabras clave como:

-   "rechazado"
-   "observaciones"
-   "riesgo"

Este método es frágil para decisiones de ingeniería o gates críticos.
Puede fallar ante sinónimos, negaciones, idioma, ambigüedad y resultados
parcialmente contradictorios.

**Dirección de mejora:** utilizar un esquema estructurado y validado que
incluya:

-   Estado/veredicto enumerado.
-   Evidencias.
-   Hallazgos.
-   Riesgos.
-   Condiciones.
-   Referencias a archivos/líneas/pruebas.
-   Justificación.
-   Nivel de confianza, si está definido de forma verificable.
-   Acciones requeridas.

El texto libre puede conservarse como explicación, pero no debe ser la
única fuente de decisión automática.

### 10.2 Permisos declarativos sin enforcement suficiente

Se identificó `deriveAgentPolicy()` como mecanismo que deriva políticas
de herramientas declaradas y deshabilita operaciones de borrado por
defecto.

Riesgo: declarar una herramienta o permiso en un archivo de agente no
debe equivaler a autorización efectiva.

**Dirección de mejora:**

-   Autorización centralizada en backend.
-   Lista permitida de operaciones.
-   Validación estricta de argumentos.
-   Alcance mínimo de permisos.
-   Separación entre capacidad declarada y permiso concedido.
-   Aprobación explícita para acciones sensibles.
-   Auditoría de quién/qué agente solicitó cada operación.
-   Denegación por defecto.
-   Pruebas negativas para accesos no autorizados.

### 10.3 Selección de skills

El matching/detección de skills observado es principalmente
léxico/básico.

**Dirección de mejora:** medir primero el baseline y luego evaluar
ranking semántico, relevancia, compatibilidad, permisos y precisión. No
introducir embeddings o infraestructura adicional sin demostrar que
mejora resultados.

### 10.4 Observabilidad fragmentada

Existen eventos y un panel, pero no se identificó una capa integral de
trazas y métricas de extremo a extremo.

**Dirección de mejora:**

-   Correlation ID por ejecución.
-   Trace ID por workflow/nodo/agente.
-   Duración y latencia por etapa.
-   Tokens/coste cuando el proveedor los exponga.
-   Reintentos y errores.
-   Estado de fallback.
-   Resultados de validación.
-   Eventos de autorización.
-   Métricas de éxito, cancelación y recuperación.
-   Vínculo entre ejecución, artefactos y logs.

No registrar secretos, tokens ni contenido sensible sin política
explícita.

### 10.5 Proveedores

Una integración configurada no equivale a un proveedor operativo. Deben
existir comprobaciones diferenciadas de credenciales, conectividad,
límites, disponibilidad y calidad.

### 10.6 CI y compatibilidad

El workflow multiplataforma existe, pero se requiere revisar sus
ejecuciones actuales, matriz, artefactos y fallos. La evidencia
histórica de Windows no sustituye resultados actuales de
Linux/macOS/Windows.

### 10.7 Documentación incompleta o duplicada

Archivos vacíos, estándares duplicados y diferencias entre ramas pueden
producir instrucciones contradictorias. Hacer inventario y resolverlo de
forma controlada.

------------------------------------------------------------------------

## 11. Evaluación de madurez orientativa

La evaluación anterior asignó las siguientes estimaciones cualitativas:

  --------------------------------------------------------------------------
  Dominio                            Madurez estimada Observación
  ---------------------- ---------------------------- ----------------------
  Storage/memory                                 95 % Área madura, protegida
                                                      y fuera del alcance de
                                                      esta evolución

  Runtime multiagente                            80 % Ejecución y
                                                      orquestación
                                                      presentes; contratos y
                                                      gobernanza por
                                                      consolidar

  Multi-model                                    75 % Proveedores/fallback
                                                      presentes; validar
                                                      operación real y
                                                      routing

  Memory & AI                                    80 % Integración y
  verification                                        mitigaciones
                                                      documentadas; no
                                                      garantizan ausencia de
                                                      alucinaciones

  Skills                                         75 % Gestión presente;
                                                      selección, confianza y
                                                      permisos requieren
                                                      mejora

  Graph Engineering                              25 % Agente y capacidades
                                                      parciales, pero no se
                                                      identificó motor
                                                      general de ejecución

  Consensus/governance                           45 % Artefactos y procesos
                                                      documentados; gates
                                                      estructurados por
                                                      consolidar

  Observability                                  50 % Eventos y panel; falta
                                                      trazabilidad integral

  CI multiplatform                               70 % Workflow configurado;
                                                      verificar resultados
                                                      reales y cobertura
  --------------------------------------------------------------------------

**Madurez global orientativa: 65--70 %.**

Estas cifras no son métricas objetivas ni porcentajes de código
terminado. No deben convertirse en objetivos de aceptación sin definir
primero indicadores, pesos y método de medición. Claude puede proponer
una medición reproducible, pero debe mantener separada la estimación
histórica de la nueva medición.

------------------------------------------------------------------------

## 12. Plan de implementación recomendado

El orden propuesto busca reducir riesgo y evitar desarrollar sobre
contratos inestables.

### Etapa 0 --- Revalidación y baseline

Objetivos:

-   Confirmar rama, HEAD y estado de trabajo.
-   Comparar `main` con `feature/evolucion-tbit`.
-   Inspeccionar los cuatro commits de diferencia.
-   Verificar documentación y código actuales.
-   Inventariar los 18 perfiles de agentes.
-   Verificar pruebas y workflows.
-   Registrar resultados reproducibles.

Entregables:

-   Informe de estado actual.
-   Matriz de diferencias documentación/código.
-   Inventario exacto de agentes.
-   Baseline de pruebas/build/CI.
-   Lista priorizada de riesgos.

Criterio de aceptación: no se inicia implementación mientras no se
conozcan la rama base, los cambios pendientes y las pruebas que
pasan/fallan.

### Etapa 1 --- Formalizar Agent Runtime

Objetivos:

-   Definir contratos de entrada/salida.
-   Estandarizar estados de ejecución.
-   Definir errores y resultados.
-   Normalizar eventos y correlación.
-   Formalizar cancelación, timeout y límites de concurrencia.
-   Definir interfaces entre orquestador, agentes, proveedores, memoria
    y skills.

Entregables:

-   Contratos tipados.
-   Esquemas de validación.
-   Diagramas de secuencia/arquitectura.
-   Pruebas unitarias y de integración.

Criterio de aceptación: agentes existentes continúan funcionando sin
regresiones y todos los resultados se pueden interpretar de manera
estructurada.

### Etapa 2 --- Gobernanza, permisos y consenso

Objetivos:

-   Reemplazar decisiones críticas basadas únicamente en palabras clave.
-   Definir un contrato estructurado de veredicto.
-   Aplicar autorización efectiva en backend.
-   Separar capacidades declaradas de permisos concedidos.
-   Implementar gates verificables y auditables.
-   Formalizar el proceso de consenso.

Entregables:

-   Schema de veredicto.
-   Validador estricto.
-   Policy enforcement central.
-   Registro de decisiones y evidencias.
-   Pruebas de permisos permitidos y denegados.
-   Contratos de consenso y gates.

Criterio de aceptación: ninguna decisión crítica ni operación sensible
depende únicamente de texto libre o de una declaración del agente.

### Etapa 3 --- Graph Engineering Runtime

Objetivos:

-   Diseñar el modelo de grafo de ejecución.
-   Validar DAG, dependencias y topología.
-   Ejecutar nodos secuenciales/paralelos.
-   Soportar fan-out/fan-in y ramas.
-   Gestionar estado, errores, reintentos, timeout y cancelación.
-   Añadir checkpoints y recuperación.
-   Integrarse con el runtime existente.
-   Mantener separado el grafo visual de memoria.

Entregables:

-   Modelo tipado de grafo.
-   Validador.
-   Scheduler/executor.
-   Adaptador de agentes.
-   Estado/checkpoints.
-   Pruebas de dependencias, paralelismo, ciclos, fallos y recuperación.
-   Diagrama editable de arquitectura y secuencia.

Criterio de aceptación: ejecutar workflows deterministas con
dependencias y ramas, recuperar ejecuciones interrumpidas cuando
corresponda y demostrar que MemoryGraph/almacenamiento no se
modificaron.

### Etapa 4 --- Model Router inteligente

Objetivos:

-   Seleccionar proveedor/modelo según capacidades requeridas.
-   Considerar contexto disponible, latencia, coste, disponibilidad y
    especialización.
-   Mantener fallback y cooldown existentes.
-   Aplicar políticas por tarea y agente.
-   Evitar rutas a proveedores no configurados o no autorizados.

Entregables:

-   Matriz de capacidades de modelos.
-   Política de routing explicable.
-   Registro de selección y fallback.
-   Pruebas con proveedores simulados y, cuando haya credenciales,
    pruebas reales controladas.

Criterio de aceptación: la elección de modelo es trazable, reproducible
bajo condiciones equivalentes y respeta límites y permisos.

### Etapa 5 --- Memoria y observabilidad de ejecución

Objetivos:

-   Correlacionar workflow, nodo, agente, proveedor y artefactos.
-   Registrar eventos y métricas.
-   Mejorar recuperación de contexto/skills con mediciones.
-   Mantener persistencia selectiva y protección de datos.
-   Evitar duplicar el almacenamiento existente.

Entregables:

-   Esquema de eventos.
-   Trazas correlacionadas.
-   Métricas de ejecución.
-   Panel de ejecución separado de visualizaciones de memoria, si se
    requiere.
-   Evaluación del matching de skills.

Criterio de aceptación: reconstruir una ejecución desde su inicio hasta
su resultado, identificar fallos y medir rendimiento sin exponer
secretos.

### Etapa 6 --- Validación integral y endurecimiento

Objetivos:

-   Pruebas unitarias, integración y extremo a extremo.
-   Pruebas de estrés y concurrencia.
-   Pruebas de fallos de proveedor.
-   Pruebas de seguridad y permisos.
-   Validación Windows/macOS/Linux.
-   Verificación de build y frontend.
-   Actualización documental.

Entregables:

-   Matriz de pruebas.
-   Resultados reproducibles.
-   Reporte de regresión.
-   Estado de CI.
-   `docs/T-BIT_BOOK.md` actualizado.
-   Informe final de implementación.

Criterio de aceptación: no hay regresiones en funcionalidades
existentes, las pruebas relevantes pasan en la matriz acordada y la
documentación coincide con el código.

------------------------------------------------------------------------

## 13. Restricciones arquitectónicas obligatorias

### 13.1 Componentes protegidos: no modificar

Salvo autorización expresa y separada del propietario del proyecto,
Claude no debe modificar, reemplazar, migrar, refactorizar ni cambiar
contratos de:

-   Q-Vault.
-   Arquitectura de almacenamiento persistente de T-BIT.
-   Formato `.tbit`.
-   `TBitFileSystem.ts`.
-   `TBitStorageService.ts`.
-   `AllocationMap`.
-   Lógica de mapas 2D y 3D.
-   MemoryGraph y visualización espacial.
-   `VoidScene`.
-   `OriginSingularity`.
-   `VitInstanceCloud`.
-   `QuantumRay`.
-   `WikiLinksMesh`.

### 13.2 No confundir subsistemas

-   El MemoryGraph es visualización/grafo de memoria persistente.
-   Graph Engineering es orquestación y ejecución de workflows/agentes.
-   No reutilizar el grafo visual como motor de ejecución.
-   No introducir lógica de ejecución dentro de componentes de
    visualización.
-   No cambiar el modelo de persistencia para facilitar el motor de
    grafos.

### 13.3 Preservación funcional

-   No reescribir la aplicación.
-   No sustituir tecnología existente por preferencia personal.
-   No eliminar funciones existentes para simplificar el diseño.
-   No crear sistemas paralelos que dupliquen proveedores, memoria,
    concurrencia o eventos.
-   Mantener compatibilidad y contratos existentes.
-   Cada cambio debe tener pruebas de no regresión.

------------------------------------------------------------------------

## 14. Criterios técnicos transversales

Toda implementación debe cumplir:

1.  **Trazabilidad:** requisito → decisión → archivos → cambio → prueba
    → resultado.
2.  **Tipado:** contratos explícitos y validación de datos externos.
3.  **Seguridad:** mínimo privilegio, denegación por defecto y
    validación en backend.
4.  **Resiliencia:** timeouts, cancelación, errores normalizados y
    reintentos acotados.
5.  **Idempotencia:** definir qué operaciones pueden repetirse sin
    efectos duplicados.
6.  **Concurrencia:** evitar condiciones de carrera y escrituras
    inconsistentes.
7.  **Observabilidad:** IDs correlacionados, logs seguros y métricas
    útiles.
8.  **Compatibilidad:** no romper agentes, proveedores, skills ni UI
    existentes.
9.  **Pruebas:** incluir casos positivos, negativos, fallos y límites.
10. **Documentación:** actualizar `docs/T-BIT_BOOK.md` en el mismo
    cambio.
11. **Simplicidad:** implementar lo solicitado con el mínimo de
    componentes nuevos.
12. **Evidencia:** no declarar implementado algo que solo existe en
    documentación o en una interfaz visual.

------------------------------------------------------------------------

## 15. Matriz mínima de pruebas para Graph Engineering

Claude debe ampliar esta matriz según el diseño, sin omitir los casos
siguientes:

  -----------------------------------------------------------------------
  Caso                                Comportamiento esperado
  ----------------------------------- -----------------------------------
  Grafo lineal A → B → C              B inicia después de A y C después
                                      de B

  Dos nodos independientes            Pueden ejecutarse en paralelo
                                      respetando el límite de
                                      concurrencia

  Fan-out/fan-in                      Todas las ramas requeridas terminan
                                      antes de la síntesis

  Dependencia fallida                 Se aplica la política definida; no
                                      se ejecutan dependientes
                                      indebidamente

  Rama condicional                    Solo se ejecuta la ruta que cumple
                                      la condición

  Ciclo no permitido                  El validador rechaza el grafo antes
                                      de ejecutar

  Nodo con timeout                    El nodo termina con estado de
                                      timeout y se aplica política

  Reintento                           Respeta máximo, backoff y
                                      clasificación de errores

  Cancelación                         Detiene trabajo pendiente y propaga
                                      cancelación donde sea seguro

  Checkpoint                          Guarda estado suficiente para
                                      recuperación

  Recuperación                        Reanuda sin repetir efectos no
                                      idempotentes

  Fallo parcial                       Conserva resultados válidos y
                                      reporta fallos por nodo

  Agente inexistente                  Falla con error estructurado antes
                                      de ejecutar

  Proveedor no disponible             Aplica fallback permitido o termina
                                      con error claro

  Permiso denegado                    La operación se bloquea en backend
                                      y queda auditada

  Entrada inválida                    El esquema rechaza la ejecución
                                      antes de producir efectos

  Ejecuciones concurrentes            No se mezclan contextos, resultados
                                      ni eventos

  Trazabilidad                        Cada evento se correlaciona con
                                      workflow, nodo y agente

  Aislamiento de memoria              El grafo de ejecución no modifica
                                      MemoryGraph ni el almacenamiento
                                      protegido
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 16. Entregables que Claude debe producir

Antes de programar:

1.  Informe de revalidación del repositorio y rama.
2.  Inventario real de los 18 agentes.
3.  Matriz de componentes existentes frente a capacidades requeridas.
4.  Diagrama de arquitectura actual y arquitectura objetivo.
5.  Especificación de contratos de Agent Runtime.
6.  Especificación de Graph Engineering Runtime.
7.  Matriz de permisos y límites de seguridad.
8.  Plan incremental de archivos a modificar.
9.  Plan de pruebas y criterios de aceptación.
10. Lista explícita de archivos protegidos que no serán modificados.

Durante la implementación:

-   Cambios pequeños y trazables.
-   Pruebas por etapa.
-   Registro de decisiones.
-   Actualización de `docs/T-BIT_BOOK.md`.
-   Reporte de cualquier discrepancia con esta evaluación.

Al terminar:

1.  Resumen de cambios por archivo.
2.  Arquitectura implementada y diferencias respecto al diseño.
3.  Pruebas ejecutadas con comandos y resultados reales.
4.  Estado de CI por sistema operativo.
5.  Riesgos o pendientes conocidos.
6.  Confirmación de que los componentes protegidos no fueron
    modificados.
7.  Actualización final de documentación.

------------------------------------------------------------------------

## 17. Instrucción de ejecución para Claude

Usa este documento como especificación de evaluación y contexto, no como
autorización para modificar todo lo descrito.

**Primero realiza una revalidación completa del estado actual.** No
empieces a programar de inmediato. Contrasta cada hallazgo con el
repositorio vigente, identifica los cuatro commits de diferencia
observados entre `feature/evolucion-tbit` y `main` (si la divergencia
sigue existiendo), confirma el inventario exacto de los 18 agentes y
determina qué partes ya están implementadas con código y pruebas.

Después presenta un plan de implementación ordenado por dependencias. La
prioridad es:

1.  Consolidar el baseline y la rama de trabajo.
2.  Formalizar contratos y gobernanza del Agent Runtime.
3.  Implementar autorización efectiva y consenso estructurado.
4.  Construir Graph Engineering Runtime como extensión del runtime
    actual.
5.  Incorporar routing inteligente y observabilidad.
6.  Validar exhaustivamente y documentar.

No crees más agentes como primera respuesta al problema. La prioridad es
lograr que los agentes existentes trabajen coordinadamente mediante
workflows gobernados y un motor de ejecución de grafos.

**Prohibición expresa:** no modificar Q-Vault, almacenamiento
persistente, `.tbit`, `TBitFileSystem.ts`, `TBitStorageService.ts`,
`AllocationMap`, MemoryGraph ni las visualizaciones 2D/3D y sus
componentes enumerados. Si una necesidad parece exigir tocar alguno de
estos elementos, detente y presenta la dependencia, el riesgo y una
alternativa que mantenga intacto el subsistema protegido.

------------------------------------------------------------------------

## 18. Conclusión

T-BIT 2.0 ya dispone de una base importante de infraestructura
multiagente y multi-modelo. La oportunidad principal es convertir esa
base en un sistema de ingeniería coordinado, verificable, gobernado y
recuperable.

La brecha más relevante no es la cantidad de agentes, sino la ausencia
---según la evidencia revisada--- de un motor general de ejecución de
grafos que coordine dependencias, condiciones, validaciones, consenso,
recuperación y trazabilidad.

La evolución debe ser incremental y compatible con la aplicación
existente. El Graph Engineering Runtime debe operar como una capa
adicional, reutilizando el runtime actual y manteniendo completamente
separado el grafo de ejecución del grafo visual de memoria.

El resultado esperado es una plataforma en la que los agentes existentes
puedan ejecutar procesos de ingeniería complejos con contratos
explícitos, permisos efectivos, consenso estructurado, selección de
modelos trazable, observabilidad y pruebas reproducibles, sin
comprometer los subsistemas estables de almacenamiento y visualización.
