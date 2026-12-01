/**
 * GraphNode — Graph Engineering Core (Fase 80, Tanda 5).
 *
 * Nodo del grafo de ejecucion. Implementa el contrato del roadmap §15:
 * identity, purpose, input/output contract, responsable, dependencias,
 * timeout/budget, retry, verificacion, comportamiento ante fallo.
 *
 * "Anti-dato": los campos `coords` son solo de visualizacion y nunca
 * afectan la semantica de ejecucion.
 */

import type {
  EdgeType,
  ExecutionBudget,
  NodeContract,
  NodeCoords3D,
  NodeId,
  NodeStatus,
  NodeType,
  RetryPolicy,
} from "./GraphTypes";

export type GraphNodeInit = {
  id: NodeId;
  type: NodeType;
  purpose: string;
  /** Nombre del agente a ejecutar (type=agent/task/verification/synthesis). */
  agent?: string;
  /** Plantilla de tarea; soporta placeholders {{node.<id>}} con la salida de otros nodos. */
  task?: string;
  /** Condicion booleana (type=branch/loop). Ver GraphExecutor.evalCondition. */
  condition?: string;
  /** id del sub-grafo (type=subgraph). */
  subGraphId?: string;
  /** Nodo loop: maximo de iteraciones. Requerido para que un ciclo sea valido. */
  maxIterations?: number;
  contract?: NodeContract;
  budget?: ExecutionBudget;
  retry?: RetryPolicy;
  /** Requerir verificacion cruzada de la salida antes de propagarla. */
  requireVerification?: boolean;
  /** Comportamiento ante fallo: "fail" (propagar) o "skip" (continuar con salida nula). */
  onFailure?: "fail" | "skip";
  coords?: NodeCoords3D;
  /** Etiquetas libres para UI / agrupacion. */
  tags?: string[];
};

export type NodeRunResult = {
  nodeId: NodeId;
  status: NodeStatus;
  output: string | null;
  attempts: number;
  startedAt?: string;
  finishedAt?: string;
  latencyMs: number;
  error?: string;
  /** true si la salida proviene del eslabon determinista (sin IA remota). */
  deterministicFallback?: boolean;
};

export class GraphNode {
  readonly id: NodeId;
  readonly type: NodeType;
  readonly purpose: string;
  readonly agent?: string;
  task?: string;
  readonly condition?: string;
  readonly subGraphId?: string;
  readonly maxIterations?: number;
  readonly contract: NodeContract;
  readonly budget: ExecutionBudget;
  readonly retry?: RetryPolicy;
  readonly requireVerification: boolean;
  readonly onFailure: "fail" | "skip";
  readonly coords?: NodeCoords3D;
  readonly tags: string[];

  status: NodeStatus = "pending";

  constructor(init: GraphNodeInit) {
    this.id = init.id;
    this.type = init.type;
    this.purpose = init.purpose;
    this.agent = init.agent;
    this.task = init.task;
    this.condition = init.condition;
    this.subGraphId = init.subGraphId;
    this.maxIterations = init.maxIterations;
    this.contract = init.contract ?? {};
    this.budget = init.budget ?? { timeoutMs: 60_000 };
    this.retry = init.retry;
    this.requireVerification = init.requireVerification ?? false;
    this.onFailure = init.onFailure ?? "fail";
    this.coords = init.coords;
    this.tags = init.tags ?? [];

    if (this.type === "loop" && (!this.maxIterations || this.maxIterations <= 0)) {
      throw new Error(`Nodo loop ${this.id}: maxIterations > 0 es obligatorio (roadmap §17)`);
    }
  }

  /** Ids de nodos de los que este nodo declara recibir entrada (para validacion de aristas falsas). */
  get declaredInputs(): string[] {
    return Object.keys(this.contract.input ?? {});
  }

  toJSON(): GraphNodeInit & { status: NodeStatus } {
    return {
      id: this.id,
      type: this.type,
      purpose: this.purpose,
      agent: this.agent,
      task: this.task,
      condition: this.condition,
      subGraphId: this.subGraphId,
      maxIterations: this.maxIterations,
      contract: this.contract,
      budget: this.budget,
      retry: this.retry,
      requireVerification: this.requireVerification,
      onFailure: this.onFailure,
      coords: this.coords,
      tags: this.tags,
      status: this.status,
    };
  }
}
