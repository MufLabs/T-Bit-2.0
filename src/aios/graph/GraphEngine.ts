/**
 * GraphEngine — Graph Engineering Core (Fase 80, Tanda 5).
 *
 * Orquestador de grafos de ejecucion:
 *  - registro de definiciones (incluidos sub-grafos);
 *  - creacion de instancias de ejecucion;
 *  - ejecucion con persistencia opcional en Q-Vault (memoryCore);
 *  - integracion con el runtime de agentes existente (AgentOrchestrator),
 *    sin duplicar el factory de proveedores (roadmap §18).
 */

import { indexExternalMemoryRecord } from "../../../memoryCore";
import { getAgentOrchestrator, type AgentOrchestrator } from "../../agents/AgentOrchestrator";
import { GraphDefinition, type GraphDefinitionInit } from "./GraphDefinition";
import { GraphExecutor, type GraphExecutionResult, type NodeExecutionContext, type NodeHandlerResult } from "./GraphExecutor";
import { GraphValidator, type ValidationResult } from "./GraphValidator";
import type { GraphId, NodeId, NodeStatus } from "./GraphTypes";

export type GraphInstance = {
  instanceId: string;
  graphId: GraphId;
  graphVersion: string;
  status: "pending" | "running" | "completed" | "failed" | "cancelled";
  outputs: Record<string, string | null>;
  statuses: Record<string, NodeStatus>;
  result?: GraphExecutionResult;
  startedAt?: string;
  finishedAt?: string;
};

export type GraphEngineOptions = {
  /** Orquestador de agentes usado por los nodos de tipo agent/task/verification/synthesis. */
  orchestrator?: AgentOrchestrator;
  /** Persistir la instancia en Q-Vault al terminar. */
  persist?: boolean;
  userId?: string;
  maxParallel?: number;
};

export type GraphNodeExecutionResult = {
  nodeId: NodeId;
  status: NodeStatus;
  output: string | null;
  error?: string;
  deterministicFallback?: boolean;
};

function newInstanceId(): string {
  return `ginst_${Date.now().toString(36)}_${Math.random().toString(16).slice(2, 8)}`;
}

function slugKeyPart(value: string): string {
  return value
    .normalize("NFC")
    .trim()
    .replace(/[^\p{L}\p{N}_-]+/gu, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);
}

export class GraphEngine {
  private readonly definitions = new Map<GraphId, GraphDefinition>();
  private readonly instances = new Map<string, GraphInstance>();

  constructor(private readonly options: GraphEngineOptions = {}) {}

  /** Registra una definicion de grafo (reemplaza si el id ya existe). */
  register(init: GraphDefinitionInit): GraphDefinition {
    const definition = new GraphDefinition(init);
    this.definitions.set(definition.id, definition);
    return definition;
  }

  /** Registra un sub-grafo referenciable por nodos de tipo "subgraph". */
  addSubGraph(init: GraphDefinitionInit): GraphDefinition {
    return this.register(init);
  }

  getDefinition(graphId: GraphId): GraphDefinition | undefined {
    return this.definitions.get(graphId);
  }

  listDefinitions(): GraphDefinition[] {
    return [...this.definitions.values()];
  }

  validate(graphId: GraphId): ValidationResult | undefined {
    const definition = this.definitions.get(graphId);
    if (!definition) return undefined;
    return GraphValidator.validate(definition.id, definition.nodes, definition.edges);
  }

  getInstance(instanceId: string): GraphInstance | undefined {
    return this.instances.get(instanceId);
  }

  listInstances(): GraphInstance[] {
    return [...this.instances.values()];
  }

  /** Crea una instancia de ejecucion sin iniciarla. */
  createInstance(graphId: GraphId): GraphInstance {
    const definition = this.definitions.get(graphId);
    if (!definition) throw new Error(`Grafo no registrado: ${graphId}`);
    const instance: GraphInstance = {
      instanceId: newInstanceId(),
      graphId: definition.id,
      graphVersion: definition.version,
      status: "pending",
      outputs: {},
      statuses: {},
    };
    this.instances.set(instance.instanceId, instance);
    return instance;
  }

  /**
   * Ejecuta un grafo registrado. Crea una instancia y devuelve el resultado.
   */
  async execute(graphId: GraphId, userId?: string): Promise<GraphExecutionResult> {
    const definition = this.definitions.get(graphId);
    if (!definition) throw new Error(`Grafo no registrado: ${graphId}`);
    const instance = this.createInstance(graphId);
    instance.status = "running";
    instance.startedAt = new Date().toISOString();

    const executor = new GraphExecutor({
      handler: this.createNodeHandler(userId),
      resolveSubGraph: (id) => this.definitions.get(id),
      maxParallel: this.options.maxParallel,
    });

    const result = await executor.execute(definition);
    instance.result = result;
    instance.outputs = result.outputs;
    instance.statuses = result.statuses;
    instance.status = result.status;
    instance.finishedAt = result.finishedAt;

    if (this.options.persist) {
      await this.persistInstance(instance, definition, userId);
    }
    return result;
  }

  /** Ejecuta un sub-grafo ya registrado y devuelve su resultado. */
  async executeSubGraph(graphId: GraphId, userId?: string): Promise<GraphExecutionResult> {
    return this.execute(graphId, userId);
  }

  /**
   * Handler por defecto: traduce nodos de agente a llamadas del
   * AgentOrchestrator existente. Los placeholders {{node.<id>}} del `task`
   * se resuelven con las salidas de los predecesores.
   */
  private createNodeHandler(userId?: string): (context: NodeExecutionContext) => Promise<NodeHandlerResult> {
    const orchestrator = this.options.orchestrator ?? getAgentOrchestrator();
    return async (context: NodeExecutionContext): Promise<NodeHandlerResult> => {
      const node = context.node;

      if (node.type === "input") {
        return { output: node.task ?? null };
      }
      if (node.type === "output" || node.type === "merge") {
        const first = Object.values(context.inputs).find((value) => value !== null && value !== undefined);
        return { output: first ?? null };
      }

      const agentName = node.agent;
      if (!agentName) {
        throw new Error(`Nodo ${node.id}: se requiere un agente para el tipo ${node.type}`);
      }
      if (!orchestrator.hasAgent(agentName)) {
        throw new Error(`Agente no encontrado en .github/agents: ${agentName}`);
      }

      const task = GraphEngine.renderTask(node.task ?? node.purpose, context);
      const run = await orchestrator.runAgent(agentName, { task, userId });
      if (run.status === "failed") {
        throw new Error(run.error ?? `Agente ${agentName} fallo`);
      }
      return { output: run.output, deterministicFallback: run.deterministicFallback };
    };
  }

  /** Resuelve placeholders {{node.<id>}} con las salidas disponibles. */
  static renderTask(template: string, context: NodeExecutionContext): string {
    return template.replace(/\{\{node\.([A-Za-z0-9_.-]+)\}\}/g, (_match, nodeId: string) => {
      const value = context.inputs[nodeId] ?? context.outputs[nodeId];
      return value ?? "";
    });
  }

  /** Persiste la instancia en Q-Vault con wikilink al grafo (memoryCore). */
  private async persistInstance(
    instance: GraphInstance,
    definition: GraphDefinition,
    userId?: string,
  ): Promise<void> {
    const key = `AI::GraphRuntime::${slugKeyPart(definition.id)}::${slugKeyPart(instance.instanceId)}`;
    const text = [
      `Ejecucion de grafo T-BIT: ${definition.name}`,
      `Instancia: ${instance.instanceId}`,
      `Estado: ${instance.status}`,
      `Nodos: ${Object.keys(instance.statuses).length}`,
      instance.result?.output ? `Salida: ${instance.result.output}` : `Error: ${instance.result?.error ?? "sin salida"}`,
      `Grafo: [[AI::GraphDefinition::${slugKeyPart(definition.id)}]]`,
    ].join("\n");

    try {
      await indexExternalMemoryRecord({
        key,
        userId: userId ?? this.options.userId ?? "ai",
        text,
        payload: {
          tipo: "graph-runtime",
          graphId: definition.id,
          graphVersion: definition.version,
          instanceId: instance.instanceId,
          status: instance.status,
          outputs: instance.outputs,
          error: instance.result?.error ?? null,
        },
        tags: ["graph-runtime", "grafo", slugKeyPart(definition.id).toLowerCase()],
        links: [`AI::GraphDefinition::${slugKeyPart(definition.id)}`],
        source: "graph-runtime",
      });
    } catch {
      // La persistencia en memoria nunca debe romper la ejecucion del grafo.
    }
  }
}
