# MUF Labs Engineering Lifecycle — especificación del diagrama

**Estado:** especificación de flujo para implementación  
**Fuente primaria de agentes:** [`MufLabs/T-Bit-2.0/.github/agents`](https://github.com/MufLabs/T-Bit-2.0/tree/main/.github/agents), rama `main`, consultada el 11 de noviembre de 2026.  
**Diagrama editable:** [MUF-LABS-ENGINEERING-LIFECYCLE-DIAGRAM.md](./MUF-LABS-ENGINEERING-LIFECYCLE-DIAGRAM.md)

## Reconciliación del catálogo

El directorio señalado en GitHub contiene **18 perfiles de agente** en la rama consultada. El diagrama representa esos 18 perfiles. El archivo [`EngineeringManager.agent.md`](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/EngineeringManager.agent.md) también menciona *Frontend Engineer* y *UI/UX Designer* como miembros típicos; no hay perfiles con esos nombres en el directorio actual y no se contabilizan como agentes configurados.

También hay una variación de nombre que conviene normalizar en la implementación: el perfil se llama **Validation Agent** en su frontmatter, aunque el archivo sea `ValidationEngineer.agent.md`; se usa el nombre de perfil en el diagrama. El título de **Database Integration Manager** se conserva como está definido.

## Catálogo de agentes representado

Los resúmenes describen el límite de responsabilidad que afecta al flujo, no sustituyen el prompt íntegro de cada perfil.

| # | Nombre configurado | Función en el ciclo | Perfil |
|---:|---|---|---|
| 1 | Engineering Manager | Coordina fases, asignaciones, ERP, autorización de implementación, aceptación y cierre; no produce decisiones técnicas ni cambia informes. | [EngineeringManager.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/EngineeringManager.agent.md) |
| 2 | Context Engineer | Construye, valida, prioriza y entrega el Execution Context Package antes de iniciar el trabajo de los agentes. | [ContextEngineer.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/ContextEngineer.agent.md) |
| 3 | Chief Architect | Evalúa arquitectura, decisiones y consistencia técnica general. | [ChiefArchitect.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/ChiefArchitect.agent.md) |
| 4 | Graph Engineering Agent | Diseña o revisa topología, dependencias, ejecución paralela, verificación y orquestación de agentes cuando el cambio lo requiere. | [GraphEngineeringAgent.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/GraphEngineeringAgent.agent.md) |
| 5 | AI Systems Engineer | Analiza arquitectura de IA, modelos, proveedores, memoria, contexto e infraestructura de IA. | [AiSystemEngineer.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/AiSystemEngineer.agent.md) |
| 6 | Prompt Engineer | Diseña y evalúa prompts; consume el paquete de contexto y crea EPR cuando el plan lo requiere. | [PromptEngineer.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/PromptEngineer.agent.md) |
| 7 | Backend Engineer | Analiza servicios, API, lógica de negocio, integraciones y componentes del servidor. | [BackendEngineering.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/BackendEngineering.agent.md) |
| 8 | Database Integration Manager | Analiza accesos e integraciones de datos, persistencia externa y consistencia. | [DatabaseIntegrationEngineer.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/DatabaseIntegrationEngineer.agent.md) |
| 9 | DevOps Engineer | Analiza infraestructura, automatización, CI/CD, despliegues y operación. | [DevOpsEngineer.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/DevOpsEngineer.agent.md) |
| 10 | Storage Engineer | Analiza persistencia, integridad, recuperación, fiabilidad y rendimiento del almacenamiento. | [StorageEngineer.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/StorageEngineer.agent.md) |
| 11 | Security Auditor | Analiza amenazas, autenticación, autorización, cifrado, integridad y secretos. | [SecurityAuditor.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/SecurityAuditor.agent.md) |
| 12 | Performance Engineer | Analiza perfiles, capacidad, consumo, cuellos de botella y optimización. | [PerformanceEngineer.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/PerformanceEngineer.agent.md) |
| 13 | UI/UX Architect | Analiza journeys, navegación, interacción, accesibilidad, usabilidad y coherencia de UI/UX. | [UI-UXArchitect.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/UI-UXArchitect.agent.md) |
| 14 | Documentation Engineer | Mantiene arquitectura, especificaciones, diagramas y documentación sincronizados con la intención y la implementación. | [DocumentationEngineer.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/DocumentationEngineer.agent.md) |
| 15 | Consensus Agent | Valida evidencia, consolida duplicados, resuelve conflictos sustentados y emite la decisión y especificación autorizada. | [ConsensusAgent.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/ConsensusAgent.agent.md) |
| 16 | Developer Agent | Implementa exclusivamente el Engineering Consensus Report/Specification aprobado. | [DeveloperAgent.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/DeveloperAgent.agent.md) |
| 17 | Code Reviewer | Revisa independientemente la implementación contra la especificación; no modifica código, no valida y no toma decisiones técnicas. | [CodeReviewer.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/CodeReviewer.agent.md) |
| 18 | Validation Agent | Verifica independientemente implementación, especificación, arquitectura, estándares, regresiones y trazabilidad antes de la aceptación. | [ValidationEngineer.agent.md](https://github.com/MufLabs/T-Bit-2.0/blob/main/.github/agents/ValidationEngineer.agent.md) |

## Contratos de proceso

### Secuencia normativa

1. **Entrada ECR:** registrar objetivo, alcance, componentes afectados, restricciones, criterios de aceptación y dependencias. Solicitante/Product Owner aporta requisitos de negocio; Project Lead/Product Owner resuelve prioridades o decisiones de negocio cuando se escalan. Solicitar aclaración si la información no basta.
2. **Contexto:** Engineering Manager carga el estado y gobierna el proceso; Context Engineer arma y valida el contexto mínimo oficial antes de iniciar cualquier agente de ingeniería.
3. **Recursos externos opcionales:** determinar necesidad; Engineering Manager aprueba el ERP antes de todo acceso externo. Asignar investigación autorizada y registrar artefactos. EPR se genera cuando aplique.
4. **Alcance y selección:** Engineering Manager coordina la evaluación de alcance y asigna solo los perfiles pertinentes. Graph Engineering Agent participa si el cambio afecta la topología de ejecución, dependencias u orquestación. Los análisis independientes pueden ejecutarse en paralelo si no existe una dependencia real.
5. **Análisis:** especialistas producen Engineering Reports (ER) con hallazgos, evidencia, referencias, riesgos y alcance. No se alteran hallazgos discrepantes para preparar el paquete.
6. **Integridad del expediente:** Engineering Manager comprueba existencia de insumos obligatorios y trazabilidad. Si faltan artefactos, vuelve al responsable correspondiente. No resuelve conflictos técnicos.
7. **Consenso:** Consensus Agent recibe el expediente completo, valida calidad de evidencia, consolida duplicados, evalúa riesgos y resuelve solo los conflictos que la evidencia permita. No decide por votación ni sustituye decisiones de negocio del Project Lead/Product Owner. Si negocio/requisitos requieren definición humana, el ECR espera esa aclaración antes de emitir una aprobación técnica utilizable.
8. **Puerta de implementación:** `APPROVED` permite continuar. `APPROVED WITH CONDITIONS` permite continuar cuando todas las condiciones estén incorporadas a la Consensus Specification, clasificadas como prerrequisito, requisito de implementación o criterio de validación, y tengan responsable/criterio de salida. Los prerrequisitos deben cumplirse antes de implementar; los requisitos y criterios restantes se implementan y validan antes de aceptación. `REQUIRES ADDITIONAL REVIEW` devuelve análisis a los especialistas. `REJECTED` bloquea implementación.
9. **Implementación:** Engineering Manager autoriza al Developer Agent. El Engineering Consensus Report y su Engineering Consensus Specification son la única fuente normativa de implementación.
10. **Revisión independiente:** asignar Code Reviewer cuando lo requiera el workflow/gobernanza. Si reporta hallazgos, Engineering Manager coordina corrección y nueva revisión. Esta revisión no reemplaza Validation Agent.
11. **Validación:** Validation Agent verifica el resultado contra ECR, Consensus Specification, arquitectura y estándares. Si falla, reabrir el ECR para corrección y revalidación. No se acepta una validación parcial.
12. **Aceptación/cierre:** tras validación satisfactoria, Engineering Manager actualiza `PROJECT_STATE.md`, archiva el paquete y cierra el ECR. Cualquier cierre debe conservar vínculos entre solicitud, análisis, decisión, implementación y validación.

### Estados y decisiones

| Objeto | Estados/decisiones del flujo |
|---|---|
| Engineering Consensus | `APPROVED` · `APPROVED WITH CONDITIONS` · `REQUIRES ADDITIONAL REVIEW` · `REJECTED` |
| ERP | `Draft` · `Submitted` · `Approved` · `In Progress` · `Completed` · `Archived` · `Cancelled` |
| Validación | Satisfactoria → aceptar y cerrar; no satisfactoria → reabrir ECR, corregir y validar de nuevo. |
| Code Review | Condicional a asignación/gobernanza del proyecto; sus hallazgos vuelven al ciclo de implementación y revisión. |

No se fija un máximo de rondas para consenso, revisión o validación: los perfiles no establecen un límite común. El máximo de tres rondas que aparece en el diagrama de referencia no se conserva como regla del flujo nuevo.

### Artefactos y conectores

| Artefacto | Creador/propietario | Condición y relación |
|---|---|---|
| ECR — Engineering Change Request | Solicitante, coordinado por Engineering Manager | Raíz de trazabilidad del cambio. |
| `PROJECT_STATE.md` | Engineering Manager coordina su actualización | Entrada de contexto y registro actualizado tras validación satisfactoria. |
| Execution Context Package | Context Engineer | Se entrega a los agentes asignados; contiene contexto curado con fuentes y límites. |
| ERP — External Resource Plan | Responsable definido en el workflow; aprueba Engineering Manager | Obligatorio antes de actividad externa cuando esta sea necesaria. |
| EPR — Engineering Prompt Record | Prompt Engineer, si aplica | Trazado al ECR/ERP y conservado con el expediente externo. |
| EER / EIR / ERR / EAR | Especialista de investigación autorizado, según tipo de evidencia | Evidencia externa ligada a ERP y ECR. No son sinónimos intercambiables. |
| ER — Engineering Report | Cada especialista asignado | Hallazgos independientes con evidencia; uno por informe requerido/asignación. |
| Engineering Consensus Report + Engineering Consensus Specification | Consensus Agent | Decisión técnica y única especificación autorizada para implementar. |
| Implementation Plan | Derivado de la especificación; si el proyecto lo requiere | No puede ampliar o reinterpretar alcance aprobado. |
| Implementation Report | Developer Agent | Relaciona cambios/ficheros con ECR y especificación. |
| EVR — Engineering Validation Report | Validation Agent | Evidencia y resultado oficial de validación. |

Las flechas del diagrama representan dependencias o entrega de artefactos. Las conexiones punteadas muestran coordinación o autoridad de gobernanza. El abanico de análisis significa asignación **selectiva**, no invocación automática de todos los perfiles. El diagrama no introduce conectores externos (API, webhook, cola, MCP u otro runtime): los perfiles definen responsabilidades y herramientas declaradas, pero la fuente no especifica un mecanismo de transporte/orquestación que justifique dibujarlo como conexión implementada.

La decisión humana sobre prioridad o requisitos de negocio corresponde al Project Lead/Product Owner. No existe una ruta de override humano que permita saltar consenso, autorización, revisión requerida o validación; Engineering Manager coordina aclaraciones, pero no sobreescribe decisiones técnicas.

### Contratos de handoff (conectores lógicos)

Estos conectores son interfaces lógicas necesarias para implementar el flujo. Son nombres estables de handoff y contratos mínimos; **no** afirman que ya exista una API, cola, webhook, MCP, base de datos o runtime. El transporte y el almacenamiento quedan por seleccionar en la arquitectura de implementación.

| ID | Origen → destino | Disparador | Entrada mínima | Resultado / condición de salida |
|---|---|---|---|---|
| C-01 `ECR_INTAKE` | Solicitante → Engineering Manager | Se registra una solicitud | `ecr_id`, objetivo, alcance, restricciones, aceptación, dependencias, solicitante | ECR identificable; aclaración solicitada si falta información esencial. |
| C-02 `CONTEXT_BUILD` | Engineering Manager → Context Engineer | ECR recibido o cambio material de contexto | ECR, `PROJECT_STATE.md`, arquitectura, estándares, ADR, documentación y código relevante | Execution Context Package (ECP) validado, con fuentes, fecha/versión y límites; o lista de faltantes. |
| C-03 `ERP_APPROVAL` | Responsable del ERP → Engineering Manager | Se requiere investigación o recursos externos | ECR, alcance externo, fuentes permitidas, responsable, entregables, restricciones/coste si aplican | ERP pasa a `Approved` o `Cancelled`/rechazado; sin aprobación no se ejecuta investigación externa. |
| C-04 `EXTERNAL_RESEARCH` | Prompt Engineer (EPR si aplica) + especialista autorizado → Engineering Manager | ERP aprobado | ECP, ERP, pregunta, límites y formato de evidencia | EPR cuando aplique; EER/EIR/ERR/EAR aplicables vinculados con ECR/ERP y procedencia. |
| C-05 `SPECIALIST_ASSIGNMENT` | Engineering Manager → cada especialista seleccionado | Scope assessment completo y contexto listo | ECR/ECP, dominio, objetivo, alcance, restricciones, criterios, dependencias, artefacto de salida esperado | Asignación aceptada; ejecución selectiva/paralela según dependencias declaradas. |
| C-06 `SPECIALIST_REPORT` | Cada especialista → expediente del ECR / Engineering Manager | Análisis asignado terminado | `ecr_id`, `agent_id`, ECP recibido, evidencia y referencias, hallazgos, riesgos, supuestos, conflictos, estado | ER versionado e inmutable para el ciclo de consenso; incompleto = devolución al autor. |
| C-07 `CONSENSUS_PACKAGE` | Engineering Manager → Consensus Agent | Insumos requeridos completos y trazables | ECR, ECP, ER requeridos, estado/arquitectura/estándares, ERP y evidencia externa cuando apliquen | Acuse de expediente completo o solicitud concreta de faltantes; no sintetizar con expediente incompleto. |
| C-08 `CONSENSUS_DECISION` | Consensus Agent → Engineering Manager | Paquete completo evaluado | Expediente C-07 | Engineering Consensus Report + Consensus Specification, decisión enum y condiciones/hallazgos trazados. |
| C-09 `IMPLEMENTATION_AUTHORIZATION` | Engineering Manager → Developer Agent | `APPROVED`, o `APPROVED WITH CONDITIONS` con todas las condiciones incorporadas a la Specification y sus prerrequisitos cumplidos | ECR, Consensus Report, única Consensus Specification autorizada, ECP aplicable | Autorización con versión/hash de Specification; condiciones de implementación/validación continúan como gates de aceptación; otros estados bloquean implementación. |
| C-10 `IMPLEMENTATION_DELIVERY` | Developer Agent → Engineering Manager | Implementación autorizada terminada | Autorización, ECR, Specification, plan si aplica | Cambios + Implementation Report con referencias ECR/Specification/evidencias; desviación requiere nuevo consenso. |
| C-11 `CODE_REVIEW` | Engineering Manager → Code Reviewer; respuesta al Manager/Developer | Revisión asignada por workflow o gobernanza | Specification, diff/cambios, Implementation Report, criterios de revisión | Hallazgos accionables o resultado sin hallazgos; revisión independiente, no modifica código ni sustituye validación. |
| C-12 `VALIDATION` | Engineering Manager → Validation Agent; EVR → Manager | Implementación lista y ruta de revisión satisfecha | ECR, Specification, Implementation Report, estado, estándares, arquitectura, cambios y evidencias | EVR con veredicto y evidencia; falla = reabrir/corregir/revalidar; éxito = listo para aceptación. |
| C-13 `ACCEPTANCE_CLOSE` | Engineering Manager → estado/archivo del proyecto | EVR satisfactorio | Expediente completo, IDs/versiones de artefactos y resultado de validación | `PROJECT_STATE.md` actualizado; paquete archivado; ECR cerrado con vínculos trazables. |
| C-14 `CLARIFICATION_OR_REWORK` | Engineering Manager → solicitante / especialista / Developer Agent | Falta de contexto/evidencia, `REQUIRES ADDITIONAL REVIEW`, hallazgo de revisión o EVR fallido | ID de artefacto y hallazgo, responsable, acción requerida, criterio de salida | Revisión versionada; reingresa en el punto correspondiente sin perder la evidencia previa. |

#### Campos comunes para contratos ejecutables

Cada handoff persistido debe incluir al menos `workflow_id`, `ecr_id`, `connector_id`, `source_agent_id`, `target_agent_id`, `artifact_ids[]`, `artifact_version`, `created_at`, `status`, `correlation_id` y `payload_ref`. Los nombres son un contrato propuesto para la implementación, no campos ya exigidos por los perfiles. Los payloads deben validar contra schemas versionados antes de aceptación; conservar autoría, procedencia y versiones; y registrar reintentos sin duplicar artefactos (idempotencia por `correlation_id` + versión). Definir autenticación/autorización, almacenamiento, mecanismo de transporte, retención, notificación, timeout/reintento y tratamiento de errores es requisito de diseño pendiente.

#### Máquina de estados del ECR

`RECEIVED → CONTEXT_READY → ANALYSIS_IN_PROGRESS → EVIDENCE_COMPLETE → CONSENSUS_PENDING → (ADDITIONAL_REVIEW → ANALYSIS_IN_PROGRESS | REJECTED/HOLD | IMPLEMENTATION_AUTHORIZED) → IMPLEMENTATION_IN_PROGRESS → (CODE_REVIEW_PENDING → IMPLEMENTATION_IN_PROGRESS | VALIDATION_PENDING) → (REWORK_REQUIRED → IMPLEMENTATION_IN_PROGRESS | ACCEPTED → ARCHIVED/CLOSED)`.

`APPROVED WITH CONDITIONS` transita a `IMPLEMENTATION_AUTHORIZED` cuando cada condición está incorporada en la Specification con tipo (`precondition`, `implementation_requirement` o `validation_gate`), responsable y criterio de salida. Las precondiciones deben cumplirse antes de autorizar; los demás tipos deben quedar implementados y validados para aceptar el cambio. `REJECTED` nunca transita a implementación. El estado operativo del ECR es distinto del estado de ERP y del veredicto de EVR. Las transiciones deben ser auditadas y preservar el historial; no se definen límites fijos de rondas.

### Herramientas declaradas en los perfiles

| Acceso declarado | Agentes |
|---|---|
| `read`, `search`, `agent` | Engineering Manager; Consensus Agent |
| `read`, `search`, `edit`, `vscode` | Chief Architect; AI Systems Engineer; Backend Engineer; Database Integration Manager; DevOps Engineer; Graph Engineering Agent; Performance Engineer; Prompt Engineer; Security Auditor; Storage Engineer; UI/UX Architect; Documentation Engineer |
| `read`, `search` | Context Engineer; Developer Agent; Code Reviewer; Validation Agent |

Estos valores describen herramientas habilitadas por perfil. `agent` declara capacidad de invocar/agenciar en el entorno que las implementa; no especifica por sí solo un protocolo de mensajes, conectores de transporte, formato de evento ni proveedor. El sistema implementador debe traducir los handoffs del diagrama a contratos y conectores ejecutables.

## Puntos de integración que debe resolver la implementación

- Resolver en el contrato ejecutable qué condición activa Code Reviewer (asignación del Manager, estándar de proyecto o ambos).
- Definir los esquemas/versiones de ECR, ECP, ERP, EPR, evidencias externas, ER, Consensus Report/Specification, Implementation Report y EVR; los archivos de agente describen los artefactos, no un schema común de máquina.
- Definir transporte de artefactos, almacenamiento, permisos, estados persistidos, reintentos, notificaciones y límites operativos. El diagrama no presupone tecnología de conectores que no esté en el catálogo.
