# MUF Labs Engineering Lifecycle

Diagrama Mermaid editable. La especificación de fases, responsabilidades, artefactos y conectores está en [MUF-LABS-ENGINEERING-LIFECYCLE-IMPLEMENTATION.md](./MUF-LABS-ENGINEERING-LIFECYCLE-IMPLEMENTATION.md).

Gráfica vectorial de alta resolución: [SVG (5200 × 3600; ampliable sin pérdida)](./MUF-LABS-ENGINEERING-LIFECYCLE.svg).

```mermaid
---
title: MUF Labs Engineering Lifecycle
---
flowchart TB
  %% Fuente de verdad: perfiles de .github/agents en MufLabs/T-Bit-2.0, rama main.
  %% Las aristas sólidas son dependencias/handoffs; punteadas son coordinación/gobernanza.
  %% C-01..C-14 remiten al registro de contratos en MUF-LABS-ENGINEERING-LIFECYCLE-IMPLEMENTATION.md.

  subgraph INTAKE["0 · Solicitud y contexto"]
    U([Solicitante / Project Lead / Product Owner]) -->|"C-01 · ECR_INTAKE"| ECR["Registrar Engineering Change Request (ECR)<br/>objetivo · alcance · restricciones · criterios de aceptación · dependencias"]
    ECR --> M1["Engineering Manager<br/>recibe y coordina; no decide contenido técnico"]
    M1 -->|"C-02 · CONTEXT_BUILD"| C1["Context Engineer<br/>construye y valida Execution Context Package (ECP)<br/>PROJECT_STATE · arquitectura · estándares · ADR · ECR · código relevante"]
    C1 --> G1{"¿Solicitud y contexto suficientes?"}
    G1 -- "No · C-14: aclarar/completar" --> U
    G1 -- "Sí" --> EXT{"¿Se requieren recursos externos?"}
  end

  subgraph EXTERNAL["1 · Recursos externos, solo si aplica"]
    ERP0["C-03 · ERP_APPROVAL<br/>Engineering Manager aprueba o rechaza External Resource Plan (ERP)<br/>define fuentes, alcance, responsable y entregables"]
    ERP0 --> ERPQ{"¿ERP aprobado?"}
    ERPQ -- "No" --> ERPH{"ERP rechazado: ¿ECR puede continuar sin investigación externa?"}
    ERPH -- "Sí, dentro del alcance disponible" --> SCOPE
    ERPH -- "No: revisar solicitud/ERP" --> ERP0
    ERPQ -- "Sí" --> EPR{"¿Se requiere Engineering Prompt Record (EPR)?"}
    EPR -- "Sí" --> PE["Prompt Engineer prepara EPR a partir del ECP y ERP"]
    EPR -- "No" --> XR
    PE --> XR["C-04 · EXTERNAL_RESEARCH<br/>Especialista asignado ejecuta investigación autorizada"]
    XR --> XART["Evidencia externa vinculada al ECR/ERP:<br/>EER · EIR · ERR · EAR"]
  end

  EXT -- "No" --> SCOPE
  EXT -- "Sí" --> ERP0
  XART --> SCOPE

  subgraph ANALYSIS["2 · Alcance y análisis especializado"]
    SCOPE["Engineering Manager coordina scope assessment<br/>selecciona agentes según dominios afectados;<br/>cada agente recibe objetivo, alcance, estándares, restricciones y entregables"]
    SCOPE --> FAN["C-05 · SPECIALIST_ASSIGNMENT<br/>Asignación selectiva · análisis independientes en paralelo<br/>Graph Engineering Agent solo si cambia topología/orquestación"]
    FAN --> ARCH["Chief Architect<br/>impacto y consistencia arquitectónica"]
    FAN --> GRAPH["Graph Engineering Agent<br/>topología, dependencias y orquestación de agentes, si aplica"]
    FAN --> AI["AI Systems Engineer<br/>arquitectura IA, proveedores, memoria e infraestructura IA"]
    FAN --> PROMPT["Prompt Engineer<br/>prompts e interacción con modelos; consume ECP"]
    FAN --> BACK["Backend Engineer<br/>APIs, lógica, integraciones y servicios"]
    FAN --> DB["Database Integration Manager<br/>fuentes de datos, integración y consistencia"]
    FAN --> DEVOPS["DevOps Engineer<br/>infraestructura, CI/CD, despliegue y operaciones"]
    FAN --> STORE["Storage Engineer<br/>persistencia, integridad, recuperación y rendimiento"]
    FAN --> SEC["Security Auditor<br/>amenazas, controles, identidad, cifrado y secretos"]
    FAN --> PERF["Performance Engineer<br/>perfilado, capacidad, eficiencia y cuellos de botella"]
    FAN --> UX["UI/UX Architect<br/>flujos, interacción, accesibilidad y sistema de diseño"]
    FAN --> DOC["Documentation Engineer<br/>sincroniza especificación, diagramas y conocimiento técnico"]
    ARCH --> ER["C-06 · SPECIALIST_REPORT<br/>Engineering Reports (ER)<br/>hallazgos independientes con evidencia y referencias"]
    GRAPH --> ER
    AI --> ER
    PROMPT --> ER
    BACK --> ER
    DB --> ER
    DEVOPS --> ER
    STORE --> ER
    SEC --> ER
    PERF --> ER
    UX --> ER
    DOC --> ER
    ER --> M2["Engineering Manager verifica integridad del paquete<br/>sin editar hallazgos ni resolver contradicciones"]
    M2 --> ARTQ{"¿Están completos los insumos requeridos?"}
    ARTQ -- "No · C-14: pedir informe/evidencia faltante" --> FAN
    ARTQ -- "Sí" --> CONS
  end

  subgraph CONSENSUS["3 · Consenso técnico y autorización"]
    CONS["C-07 · CONSENSUS_PACKAGE<br/>Consensus Agent recibe ECR · ECP · ERP/EPR/evidencia (si aplican)<br/>ER · PROJECT_STATE · arquitectura · estándares · ADR y soporte"]
    CONS --> CEVAL["Valida evidencia · consolida duplicados · analiza impacto/riesgo<br/>resuelve conflictos solo con evidencia; si falta, solicita análisis adicional"]
    CEVAL --> CR["C-08 · CONSENSUS_DECISION<br/>Engineering Consensus Report<br/>clasificación · hallazgos · rationale · riesgos · trazabilidad<br/>Engineering Consensus Specification"]
    CR --> DEC{"Decisión técnica del Consensus Agent"}
    DEC -- "REQUIRES ADDITIONAL REVIEW · C-14" --> FAN
    DEC -- "REJECTED" --> HOLD([No autorizar implementación<br/>pausar o replantear el ECR; no marcarlo como cerrado<br/>sin ruta de override que omita los gates])
    DEC -- "APPROVED" --> AUTH
    DEC -- "APPROVED WITH CONDITIONS" --> COND{"¿Condiciones trazadas en Specification<br/>y prerrequisitos cumplidos?"}
    COND -- "No · C-14" --> HOLD
    COND -- "Sí · requisitos/gates continúan" --> AUTH
    AUTH["C-09 · IMPLEMENTATION_AUTHORIZATION<br/>Engineering Manager autoriza Developer Agent<br/>solo sobre Report/Specification aprobados; no reinterpreta consenso"]
  end

  subgraph DELIVERY["4 · Implementación, revisión y validación"]
    AUTH --> DEV["Developer Agent implementa estrictamente la ECS<br/>sin cambiar alcance/requisitos; registra cambios y evidencia"]
    DEV --> IMP["C-10 · IMPLEMENTATION_DELIVERY<br/>Implementation Report + cambios de código<br/>trazados a ECR, Consensus Report y Specification"]
    IMP --> REVIEWQ{"¿Code Reviewer fue asignado<br/>o lo exige la gobernanza del proyecto?"}
    REVIEWQ -- "Sí" --> REV["C-11 · CODE_REVIEW<br/>Code Reviewer revisión independiente<br/>conformidad, defectos, regresiones, alcance y trazabilidad<br/>no modifica código, no valida ni toma decisiones"]
    REV --> RVQ{"¿Hallazgos que requieren corrección?"}
    RVQ -- "Sí: observaciones al Manager/Developer" --> DEV
    RVQ -- "No" --> VAL
    REVIEWQ -- "No" --> VAL
    VAL["C-12 · VALIDATION<br/>Validation Agent verifica independientemente<br/>ECS · ECR · estándares · arquitectura · completitud · regresiones · trazabilidad"]
    VAL --> EVR["Engineering Validation Report (EVR)<br/>evidencia · excepciones · decisión de readiness"]
    EVR --> VQ{"¿Validación satisfactoria?"}
    VQ -- "No · C-14: reabrir ECR y corregir" --> DEV
    VQ -- "Sí" --> ACCEPT["Engineering Manager acepta cambio<br/>actualiza PROJECT_STATE.md, estado, milestone e historial"]
  end

  subgraph CLOSE["5 · Cierre y archivo trazable"]
    ACCEPT --> ARC["C-13 · ACCEPTANCE_CLOSE<br/>Archivar paquete y verificar vínculos:<br/>ECR ↔ ERP/EPR/EER/EIR/EAR (si aplican) ↔ ER ↔ Consensus Report/Specification<br/>↔ Implementation Plan (si aplica) ↔ Implementation Report ↔ EVR ↔ PROJECT_STATE.md"]
    ARC --> END([ECR cerrado únicamente tras validación satisfactoria])
  end

  M1 -. "gobierna estados, asignaciones y artefactos" .-> SCOPE
  M1 -. "gobierna ERP y autorización externa" .-> ERP0
  M2 -. "C-07 · entrega paquete sin alterar conclusiones" .-> CONS
  CONS -. "decisión técnica; no por mayoría" .-> AUTH
  M1 -. "coordina revisión cuando corresponde" .-> REV
  M1 -. "asigna validación y recibe EVR" .-> VAL
  %% C-14 · CLARIFICATION_OR_REWORK: retornos por faltantes, revisión adicional o validación fallida.

  classDef governance fill:#eaf2ff,stroke:#1d4ed8,color:#0f172a;
  classDef specialist fill:#eefbf3,stroke:#16803c,color:#0f172a;
  classDef artifact fill:#f4efff,stroke:#7541b8,color:#0f172a;
  classDef decision fill:#fff5e8,stroke:#df6b00,color:#0f172a;
  classDef stop fill:#fff0f0,stroke:#c73535,color:#0f172a;
  class M1,M2,SCOPE,AUTH,ACCEPT governance;
  class C1,ARCH,GRAPH,AI,PROMPT,BACK,DB,DEVOPS,STORE,SEC,PERF,UX,DOC,XR,REV,VAL specialist;
  class ECR,XART,ER,CR,IMP,EVR,ARC artifact;
  class G1,EXT,ERPQ,ERPH,EPR,ARTQ,DEC,COND,REVIEWQ,RVQ,VQ decision;
  class HOLD stop;

```
