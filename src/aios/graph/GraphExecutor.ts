/**
 * GraphExecutor — Graph Engineering Core (Fase 80, Tanda 5).
 *
 * Ejecutor del grafo: planificacion topologica, paralelismo acotado,
 * ejecucion condicional (branch/merge), sub-grafos, bucles cognitivos
 * acotados, reintentos y presupuestos por nodo (roadmap §17).
 *
 * Reglas duras:
 *  - Ningun loop es infinito: `maxIterations` es obligatorio y validado.
 *  - Los nodos independientes se ejecutan en paralelo (pool propio, sin
 *    dependencias nuevas, coherente con D-002).
 *  - Ningun nodo muta el grafo: el estado vive en la instancia de ejecucion.
 */

import { evaluateCondition, type ConditionContext } from "./GraphCondition";
import type { GraphDefinition } from "./GraphDefinition";
import { GraphNode, type NodeRunResult } from "./GraphNode";
import { GraphValidator, type ValidationResult } from "./GraphValidator";
import type { GraphId, NodeId, NodeStatus } from "./GraphTypes";

export type NodeExecutionContext = {
  node: GraphNode;
  /** Salidas de los predecesores activos, indexadas por id de nodo origen. */
  inputs: Record<string, string | null>;
  /** Estado global de la ejecucion (salidas ya producidas). */
  outputs: Record<string, string | null>;
  statuses: Record<string, NodeStatus>;
  attempt: number;
  iteration: number;
  signal: AbortSignal;
  /** Interno: true cuando el handler externo debe ejecutarse incluso en nodos input. */
  inputsFromHandler?: boolean;
};

export type NodeHandlerResult = {
  output: string | null;
  deterministicFallback?: boolean;
};

export type NodeHandler = (context: NodeExecutionContext) => Promise<NodeHandlerResult>;

export type GraphExecutorOptions = {
  /** Ejecutor de nodos. Si se omite, solo se ejecutan nodos input/output/merge. */
  handler?: NodeHandler;
  /** Resuelve definiciones de sub-grafos por id. */
  resolveSubGraph?: (graphId: GraphId) => GraphDefinition | undefined;
  /** Maximo de nodos concurrentes. */
  maxParallel?: number;
  onNodeStart?: (nodeId: NodeId, iteration: number) => void;
  onNodeComplete?: (result: NodeRunResult) => void;
  onNodeError?: (nodeId: NodeId, error: string, willRetry: boolean) => void;
};

export type GraphExecutionResult = {
  graphId: GraphId;
  status: "completed" | "failed" | "cancelled";
  nodeResults: NodeRunResult[];
  /** Salida final (nodo output del grafo). */
  output: string | null;
  outputs: Record<string, string | null>;
  statuses: Record<string, NodeStatus>;
  startedAt: string;
  finishedAt: string;
  latencyMs: number;
  error?: string;
  /** Grafo que fallo (en sub-grafos anidados). */
  failedGraphId?: GraphId;
};

const RESOLVED_STATUSES: NodeStatus[] = ["completed", "failed", "skipped", "cancelled"];
const DEFAULT_MAX_PARALLEL = 4;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, nodeId: NodeId): Promise<T> {
  if (!timeoutMs || timeoutMs <= 0) return promise;
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout ${timeoutMs} ms en nodo ${nodeId}`)), timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/** Pool de concurrencia propio (mismo criterio que D-002, sin dependencias). */
class NodePool {
  private active = 0;
  private readonly queue: Array<() => void> = [];

  constructor(private readonly limit: number) {}

  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.active >= this.limit) {
      await new Promise<void>((resolve) => this.queue.push(resolve));
    }
    this.active += 1;
    try {
      return await fn();
    } finally {
      this.active -= 1;
      const next = this.queue.shift();
      if (next) next();
    }
  }
}

export class GraphExecutor {
  private readonly pool: NodePool;
  private readonly controller = new AbortController();

  constructor(private readonly options: GraphExecutorOptions = {}) {
    this.pool = new NodePool(Math.max(1, options.maxParallel ?? DEFAULT_MAX_PARALLEL));
  }

  /** Cancela la ejecucion en curso (nodos pendientes pasan a cancelled). */
  cancel(): void {
    this.controller.abort();
  }

  async execute(definition: GraphDefinition): Promise<GraphExecutionResult> {
    const startedAt = new Date();
    const validation: ValidationResult = GraphValidator.validate(definition.id, definition.nodes, definition.edges);

    const outputs: Record<string, string | null> = {};
    const statuses: Record<string, NodeStatus> = {};
    const nodeResults: NodeRunResult[] = [];
    for (const node of definition.nodes) statuses[node.id] = "pending";

    const hardCycle = validation.issues.some((issue) => issue.code === "CYCLE");
    if (hardCycle) {
      const error = validation.issues.map((issue) => issue.message).join("; ");
      return {
        graphId: definition.id,
        status: "failed",
        nodeResults,
        output: null,
        outputs,
        statuses,
        startedAt: startedAt.toISOString(),
        finishedAt: new Date().toISOString(),
        latencyMs: Date.now() - startedAt.getTime(),
        error,
        failedGraphId: definition.id,
      };
    }

    /** Decisiones de branch: nodeId -> true si la rama se toma. */
    const branchDecisions = new Map<NodeId, boolean>();
    /** Aristas activadas por un branch: edgeId -> boolean. */
    const edgeActivation = new Map<string, boolean>();
    let fatalError: string | undefined;

    const isResolved = (id: NodeId): boolean => RESOLVED_STATUSES.includes(statuses[id] ?? "pending");

    const edgeIsActive = (edgeId: string): boolean => {
      const activation = edgeActivation.get(edgeId);
      return activation === undefined ? true : activation;
    };

    const computeActiveInputs = (nodeId: NodeId): Record<string, string | null> => {
      const inputs: Record<string, string | null> = {};
      for (const edge of definition.incoming(nodeId)) {
        if (!edgeIsActive(edge.id)) continue;
        inputs[edge.from] = outputs[edge.from] ?? null;
      }
      return inputs;
    };

    const allInputsResolved = (nodeId: NodeId): boolean => {
      for (const edge of definition.incoming(nodeId)) {
        const source = definition.getNode(edge.from);
        if (!source) continue;
        if (source.type === "branch") {
          if (!branchDecisions.has(source.id)) return false;
          // Si la arista es condicional y ya esta decidida como inactiva, no bloquea.
          if (edge.type === "conditional" && edgeActivation.has(edge.id) && !edgeActivation.get(edge.id)) continue;
          continue;
        }
        if (source.type === "loop" && edge.from === source.id) {
          // Auto-lazo del loop: se considera resuelto si el loop ya esta
          // en ejecucion (su estado es "running" o ya produjo iteraciones).
          if (statuses[source.id] !== "running" && !isResolved(source.id)) return false;
          continue;
        }
        if (!isResolved(edge.from)) return false;
      }
      return true;
    };

    const upstreamFailed = (nodeId: NodeId): boolean =>
      definition.incoming(nodeId).some((edge) => {
        if (!edgeIsActive(edge.id)) return false;
        const source = definition.getNode(edge.from);
        if (!source || source.type === "branch") return false;
        return statuses[edge.from] === "failed";
      });

    const pending = new Set<NodeId>(definition.nodes.map((node) => node.id));
    /** Iteracion cognitiva del nodo loop actualmente en ejecucion. */
    const loopIteration = new Map<NodeId, number>();

    const runNode = async (node: GraphNode): Promise<void> => {
      const nodeStartedAt = Date.now();
      const maxAttempts = Math.max(1, node.retry?.maxAttempts ?? 1);
      let attempt = 0;
      let lastError: string | undefined;
      const resultsBefore = nodeResults.length;

      while (attempt < maxAttempts) {
        attempt += 1;
        node.status = "running";
        statuses[node.id] = "running";
        this.options.onNodeStart?.(node.id, 1);
        try {
          const outputsSnapshot = { ...outputs };
          const statusesSnapshot = { ...statuses };
          const inputs = computeActiveInputs(node.id);
          const iteration = node.type === "loop" ? (loopIteration.get(node.id) ?? 0) + 1 : 1;
          const context: NodeExecutionContext = {
            node,
            inputs,
            outputs: outputsSnapshot,
            statuses: statusesSnapshot,
            attempt,
            iteration,
            signal: this.controller.signal,
            inputsFromHandler: true,
          };

          const handled = await withTimeout(
            this.executeNode(node, context),
            node.budget.timeoutMs,
            node.id,
          );

          if (node.type === "loop") {
            loopIteration.set(node.id, iteration);
          }

          outputs[node.id] = handled.output;
          statuses[node.id] = "completed";
          node.status = "completed";
          // Un loop acumula un NodeRunResult por iteracion cognitiva.
          const result: NodeRunResult = {
            nodeId: node.id,
            status: "completed",
            output: handled.output,
            attempts: attempt,
            startedAt: new Date(nodeStartedAt).toISOString(),
            finishedAt: new Date().toISOString(),
            latencyMs: Date.now() - nodeStartedAt,
            deterministicFallback: handled.deterministicFallback,
          };
          nodeResults.push(result);
          this.options.onNodeComplete?.(result);

          if (node.type === "branch") {
            // La decision del branch y la activacion de sus aristas se evaluan
            // con las salidas YA producidas (incluida la del propio branch).
            outputs[node.id] = handled.output;
            const decision = evaluateBranch(node, outputs, statuses);
            branchDecisions.set(node.id, decision);
            for (const edge of definition.outgoing(node.id)) {
              if (edge.type !== "conditional") continue;
              const active = decision
                && (edge.when ? evaluateWhen(edge.when, outputs, statuses) : true);
              edgeActivation.set(edge.id, active);
            }
          }
          return;
        } catch (error) {
          lastError = error instanceof Error ? error.message : String(error);
          const willRetry = attempt < maxAttempts && !this.controller.signal.aborted;
          this.options.onNodeError?.(node.id, lastError, willRetry);
          if (!willRetry) {
            // Ultimo intento fallido: registrar el resultado de fallo ahora.
            const result: NodeRunResult = {
              nodeId: node.id,
              status: "failed",
              output: null,
              attempts: attempt,
              startedAt: new Date(nodeStartedAt).toISOString(),
              finishedAt: new Date().toISOString(),
              latencyMs: Date.now() - nodeStartedAt,
              error: lastError,
            };
            nodeResults.push(result);
            this.options.onNodeComplete?.(result);
            outputs[node.id] = null;
            statuses[node.id] = "failed";
            node.status = "failed";
            if (node.onFailure === "fail") {
              fatalError = `Nodo ${node.id} fallo: ${lastError}`;
            }
            return;
          }
          const backoff = node.retry?.backoffMs ?? 0;
          if (backoff > 0) await delay(backoff * attempt);
        }
      }

      // Caso inalcanzable en la practica (el ultimo intento ya registra el
      // fallo dentro del catch), pero se deja por guarda defensiva.
      if (statuses[node.id] !== "failed") {
        outputs[node.id] = null;
        statuses[node.id] = "failed";
        node.status = "failed";
        const result: NodeRunResult = {
          nodeId: node.id,
          status: "failed",
          output: null,
          attempts: attempt,
          startedAt: new Date(nodeStartedAt).toISOString(),
          finishedAt: new Date().toISOString(),
          latencyMs: Date.now() - nodeStartedAt,
          error: lastError,
        };
        nodeResults.push(result);
        this.options.onNodeComplete?.(result);
        if (node.onFailure === "fail") {
          fatalError = `Nodo ${node.id} fallo: ${lastError}`;
        }
      }
    };

    while (pending.size > 0) {
      if (this.controller.signal.aborted) {
        fatalError = fatalError ?? "Ejecucion cancelada";
        break;
      }
      if (fatalError) {
        // Propagar el fallo a los nodos aun pendientes como omitidos.
        for (const nodeId of pending) {
          const node = definition.getNode(nodeId)!;
          node.status = "skipped";
          statuses[nodeId] = "skipped";
          outputs[nodeId] = null;
          const result: NodeRunResult = {
            nodeId,
            status: "skipped",
            output: null,
            attempts: 0,
            latencyMs: 0,
            error: fatalError,
          };
          nodeResults.push(result);
          this.options.onNodeComplete?.(result);
        }
        pending.clear();
        break;
      }

      const ready: GraphNode[] = [];
      for (const nodeId of pending) {
        const node = definition.getNode(nodeId)!;
        if (node.type !== "branch" && !allInputsResolved(nodeId)) continue;
        if (node.type !== "branch" && node.type !== "merge") {
          // Si TODAS las entradas condicionales directas estan inactivas, el nodo es inalcanzable.
          const directConditional = definition.incoming(nodeId).filter((edge) => edge.type === "conditional");
          const branchSourceResolved = directConditional.every((edge) => branchDecisions.has(edge.from));
          if (branchSourceResolved && directConditional.length > 0) {
            const allInactive = directConditional.every((edge) => !edgeIsActive(edge.id));
            if (allInactive) {
              // Rama inalcanzable: marcar como skipped.
              outputs[nodeId] = null;
              statuses[nodeId] = "skipped";
              node.status = "skipped";
              const result: NodeRunResult = {
                nodeId,
                status: "skipped",
                output: null,
                attempts: 0,
                latencyMs: 0,
                error: "Rama inactiva",
              };
              nodeResults.push(result);
              this.options.onNodeComplete?.(result);
              pending.delete(nodeId);
              continue;
            }
          }
        }
        if (upstreamFailed(nodeId)) {
          // Dependencia upstream fallida: el nodo se omite (su salida es nula).
          outputs[nodeId] = null;
          statuses[nodeId] = "skipped";
          node.status = "skipped";
          const result: NodeRunResult = {
            nodeId,
            status: "skipped",
            output: null,
            attempts: 0,
            latencyMs: 0,
            error: "Dependencia upstream fallida",
          };
          nodeResults.push(result);
          this.options.onNodeComplete?.(result);
          pending.delete(nodeId);
          continue;
        }
        if (node.type === "merge") {
          const allIncoming = definition.incoming(nodeId);
          // Esperar a que todos los predecesores esten resueltos: los branches
          // pendientes bloquean; las ramas inactivas ya quedaron skipped.
          const anyIncomingPending = allIncoming.some((edge) => {
            const source = definition.getNode(edge.from);
            if (source?.type === "branch") return !branchDecisions.has(edge.from);
            return !isResolved(edge.from);
          });
          if (anyIncomingPending) continue;
          const activeIncoming = allIncoming.filter((edge) => edgeIsActive(edge.id));
          // El merge se omite si ninguna arista entrante esta activa (todas
          // las ramas quedaron inactivas tras la decision del branch).
          if (activeIncoming.length === 0) {
            outputs[nodeId] = null;
            statuses[nodeId] = "skipped";
            node.status = "skipped";
            const result: NodeRunResult = {
              nodeId,
              status: "skipped",
              output: null,
              attempts: 0,
              latencyMs: 0,
              error: "Ninguna rama activa llego al merge",
            };
            nodeResults.push(result);
            this.options.onNodeComplete?.(result);
            pending.delete(nodeId);
            continue;
          }
        }
        ready.push(node);
      }

      if (ready.length === 0) {
        // Bloqueo: nodos pendientes cuyas dependencias no podran resolverse.
        for (const nodeId of pending) {
          const node = definition.getNode(nodeId)!;
          node.status = "cancelled";
          statuses[nodeId] = "cancelled";
          outputs[nodeId] = null;
          const result: NodeRunResult = {
            nodeId,
            status: "cancelled",
            output: null,
            attempts: 0,
            latencyMs: 0,
            error: "Dependencias no resueltas (posible ciclo)",
          };
          nodeResults.push(result);
          this.options.onNodeComplete?.(result);
        }
        pending.clear();
        fatalError = fatalError ?? "El grafo no pudo completarse: dependencias irresolubles";
        break;
      }

      await Promise.all(
        ready.map((node) => this.pool.run(async () => {
          await runNode(node);
          // Un loop que aun debe continuar permanece pendiente para re-ejecutarse.
          const isLoop = node.type === "loop";
          const currentIteration = loopIteration.get(node.id) ?? 0;
          const maxIterations = node.maxIterations ?? 1;
          const condition = node.condition;
          const shouldContinue = isLoop && node.status === "completed" &&
            currentIteration < maxIterations &&
            (!condition || evaluateCondition(condition, {
              outputs: { ...outputs, [node.id]: outputs[node.id] },
              statuses,
              iteration: currentIteration,
            }));
          if (!shouldContinue) {
            pending.delete(node.id);
          }
        })),
      );
    }

    const outputNode = definition.outputNode;
    const finalOutput = outputNode ? outputs[outputNode.id] ?? null : null;
    const finishedAt = new Date();
    const status = fatalError ? (this.controller.signal.aborted ? "cancelled" : "failed") : "completed";

    return {
      graphId: definition.id,
      status,
      nodeResults,
      output: finalOutput,
      outputs,
      statuses,
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      latencyMs: finishedAt.getTime() - startedAt.getTime(),
      error: fatalError,
      failedGraphId: fatalError ? definition.id : undefined,
    };
  }

  /** Despacha el nodo segun su tipo: handler externo, sub-grafo o loop. */
  private async executeNode(node: GraphNode, context: NodeExecutionContext): Promise<NodeHandlerResult> {
    if (node.type === "input") {
      // El nodo input no invoca al handler externo: su salida es su `task`.
      // El flag `inputsFromHandler` solo aplica a la etapa de calculo de
      // contexto, no a la ejecucion del nodo.
      return { output: node.task ?? null };
    }
    if (node.type === "subgraph") {
      return this.executeSubGraph(node, context);
    }
    if (node.type === "loop") {
      return this.executeLoop(node, context);
    }
    if (node.type === "output") {
      const handler = this.options.handler;
      if (!handler) {
        const inputs = context.inputs;
        const first = Object.values(inputs).find((value) => value !== null && value !== undefined);
        return { output: first ?? null };
      }
      return handler(context);
    }
    const handler = this.options.handler;
    if (!handler) {
      throw new Error(`Nodo ${node.id} (${node.type}) requiere un handler de ejecucion`);
    }
    return handler(context);
  }

  /** Ejecuta un sub-grafo y proyecta su nodo output al nodo padre. */
  private async executeSubGraph(node: GraphNode, context: NodeExecutionContext): Promise<NodeHandlerResult> {
    if (!node.subGraphId) throw new Error(`Nodo subgraph ${node.id} sin subGraphId`);
    const resolver = this.options.resolveSubGraph;
    const subDefinition = resolver?.(node.subGraphId);
    if (!subDefinition) throw new Error(`Sub-grafo no encontrado: ${node.subGraphId}`);

    // El contexto del padre se inyecta ANTES de ejecutar el sub-grafo:
    // las entradas del padre se concatenan a la tarea del primer nodo
    // ejecutable del sub-grafo.
    const inherited = Object.entries(context.inputs)
      .filter(([, value]) => value !== null && value !== undefined)
      .map(([key, value]) => `[[${key}]] ${value}`)
      .join("\n\n");
    if (inherited) {
      const firstNode = subDefinition.nodes.find((sub) => sub.type !== "input" && sub.task);
      if (firstNode?.task) {
        firstNode.task = `${inherited}\n\n${firstNode.task}`;
      }
    }

    const subExecutor = new GraphExecutor({
      ...this.options,
      resolveSubGraph: this.options.resolveSubGraph,
      onNodeStart: undefined,
      onNodeComplete: undefined,
      onNodeError: undefined,
    });
    const subResult = await subExecutor.execute(subDefinition);
    if (subResult.status !== "completed") {
      throw new Error(`Sub-grafo ${subDefinition.id} no completo: ${subResult.error ?? subResult.status}`);
    }
    return { output: subResult.output };
  }

  /**
   * Loop cognitivo acotado: ejecuta el handler repetidamente hasta que la
   * condicion deje de cumplirse o se alcance `maxIterations` (roadmap §17).
   * La iteracion actual viene del contexto (`context.iteration`), fijada por
   * el planificador del executor para los nodos con auto-lazo.
   */
  private async executeLoop(node: GraphNode, context: NodeExecutionContext): Promise<NodeHandlerResult> {
    const handler = this.options.handler;
    if (!handler) throw new Error(`Nodo loop ${node.id} requiere un handler de ejecucion`);
    const maxIterations = node.maxIterations ?? 1;
    this.options.onNodeStart?.(node.id, context.iteration);
    const loopContext: NodeExecutionContext = { ...context, iteration: context.iteration };
    const last = await withTimeout(handler(loopContext), node.budget.timeoutMs, node.id);

    if (node.condition) {
      const snapshot: ConditionContext = {
        outputs: { ...context.outputs, [node.id]: last.output },
        statuses: { ...context.statuses, [node.id]: "running" },
        iteration: context.iteration,
      };
      // Si la condicion sigue cumplida y quedan iteraciones, el nodo vuelve
      // a encolarse (auto-lazo); si no, termina.
      if (evaluateCondition(node.condition, snapshot) && context.iteration < maxIterations) {
        // La continuacion del loop la decide el planificador via loopIteration.
        node.status = "running";
      }
    }
    return last;
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function evaluateBranch(
  node: GraphNode,
  outputs: Record<string, string | null>,
  statuses: Record<string, NodeStatus>,
): boolean {
  if (!node.condition) return true;
  return evaluateCondition(node.condition, { outputs, statuses });
}

function evaluateWhen(
  when: string,
  outputs: Record<string, string | null>,
  statuses: Record<string, NodeStatus>,
): boolean {
  return evaluateCondition(when, { outputs, statuses });
}
