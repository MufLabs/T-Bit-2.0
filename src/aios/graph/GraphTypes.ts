/**
 * GraphTypes — Graph Engineering Core (Fase 80, Tanda 5).
 *
 * Tipos base del grafo de ejecucion de T-BIT. El grafo de ejecucion es
 * DISTINTO del mapa de memoria (MemoryGraph / Q-Vault 2D/3D): aqui los nodos
 * son unidades de trabajo ejecutables (agentes, verificaciones, sintesis) y
 * las aristas son dependencias REALES de ejecucion (ver roadmap §16).
 *
 * Contrato por nodo (roadmap §15): identity, purpose, input/output contract,
 * responsable, dependencias, timeout/budget, retry, verificacion y
 * comportamiento ante fallo. Ver GraphNode.
 */

export type NodeType =
  | "task" // ejecuta una tarea via AgentOrchestrator
  | "agent" // ejecuta un agente especifico por nombre
  | "verification" // valida la salida de otros nodos (anti-alucinacion)
  | "synthesis" // consolida salidas (fan-in)
  | "branch" // evalua una condicion y elige camino
  | "merge" // punto de union de ramas condicionales
  | "subgraph" // ejecuta un sub-grafo compuesto
  | "loop" // bucle cognitivo acotado (planificar->ejecutar->evaluar->corregir)
  | "input" // nodo de entrada: provee contexto inicial
  | "output" // nodo de salida: expone el resultado final
  | "retry" // reintento de otro nodo con politica acotada
  | "humanApproval" // aprobacion humana requerida explicitamente
  ;

export type EdgeType =
  | "dependency" // B requiere la salida de A (dependencia real)
  | "verification" // B verifica la salida de A
  | "consensus" // B participa en consenso con A
  | "data" // flujo de datos A -> B (subconjunto de dependency)
  | "conditional" // arista activada solo si la condicion del branch se cumple
  ;

export type NodeStatus =
  | "pending"
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "skipped"
  | "cancelled"
  ;

export type GraphStatus =
  | "draft"
  | "validated"
  | "running"
  | "paused"
  | "completed"
  | "failed"
  | "cancelled"
  ;

/** Coordenadas 3D para la visualizacion "Mia" (Fase 9). No afectan la ejecucion. */
export type NodeCoords3D = { x: number; y: number; z: number };

/** Contrato de entrada/salida de un nodo (roadmap §15). */
export type NodeContract = {
  /** Esquema descriptivo de lo que el nodo espera recibir (por id de nodo origen). */
  input?: Record<string, string>;
  /** Esquema descriptivo de lo que el nodo produce. */
  output?: Record<string, string>;
};

/** Politica de reintento (roadmap §17: todo bucle/reintento requiere limites). */
export type RetryPolicy = {
  maxAttempts: number;
  /** Retardo base en ms; backoff exponencial simple. */
  backoffMs: number;
  /** Solo reintentar si el error matchea (substring, case-insensitive). Vacio = cualquiera. */
  retryOn?: string[];
};

/** Presupuesto de ejecucion del nodo (timeout/budget, roadmap §15/§17). */
export type ExecutionBudget = {
  timeoutMs: number;
  /** Tope de llamadas a proveedor IA dentro del nodo. 0 = sin tope explicito. */
  maxProviderCalls?: number;
  /** Tope de iteraciones de tool-calling. */
  maxToolIterations?: number;
};

export type GraphId = string;
export type NodeId = string;
export type EdgeId = string;
