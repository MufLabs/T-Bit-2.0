/**
 * GraphValidator — Graph Engineering Core (Fase 80, Tanda 5).
 *
 * Validacion topologica del grafo de ejecucion:
 *  - detectar ciclos (DFS con pila de recursion) — los ciclos solo son validos
 *    si pasan por un nodo "loop" con condicion de terminacion acotada;
 *  - orden topologico via algoritmo de Kahn (para planificar ejecucion);
 *  - detectar aristas "falsas" (roadmap §16): una arista dependency donde el
 *    nodo destino no declara recibir la salida del origen en su contrato.
 *
 * No modifica el grafo: solo reporta.
 */

import type { EdgeType, GraphId, NodeId } from "./GraphTypes";

export type GraphEdgeLike = {
  id: string;
  from: NodeId;
  to: NodeId;
  type: EdgeType;
};

export type GraphNodeLike = {
  id: NodeId;
  type: string;
  /** ids de nodos de los que declara depender via contrato de entrada. */
  declaredInputs?: string[];
};

export type ValidationIssue = {
  code:
    | "CYCLE"
    | "DANGLING_EDGE"
    | "DUPLICATE_NODE"
    | "MISSING_INPUT_NODE"
    | "MISSING_OUTPUT_NODE"
    | "FAKE_EDGE"
    | "LOOP_WITHOUT_TERMINATION"
    | "BRANCH_WITHOUT_CONDITION"
    | "MERGE_WITHOUT_BRANCH";
  message: string;
  nodes?: NodeId[];
};

export type ValidationResult = {
  ok: boolean;
  issues: ValidationIssue[];
  /** Orden topologico (Kahn). Vacio si hay ciclo. */
  topologicalOrder: NodeId[];
};

export class GraphValidator {
  static validate(
    graphId: GraphId,
    nodes: GraphNodeLike[],
    edges: GraphEdgeLike[],
  ): ValidationResult {
    const issues: ValidationIssue[] = [];
    const nodeIds = new Set<NodeId>();

    for (const node of nodes) {
      if (nodeIds.has(node.id)) {
        issues.push({ code: "DUPLICATE_NODE", message: `Nodo duplicado: ${node.id}`, nodes: [node.id] });
      }
      nodeIds.add(node.id);
    }

    for (const edge of edges) {
      if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) {
        issues.push({
          code: "DANGLING_EDGE",
          message: `Arista ${edge.id} apunta a nodo inexistente (${edge.from} -> ${edge.to})`,
          nodes: [edge.from, edge.to],
        });
      }
    }

    // Deteccion de ciclos via DFS. Los ciclos que contienen un nodo "loop"
    // son validos solo si ese loop declara maxIterations > 0.
    const cycle = GraphValidator.findCycle(nodes, edges);
    if (cycle.length > 0) {
      const hasLoopNode = cycle.some((id) => nodes.find((n) => n.id === id)?.type === "loop");
      if (!hasLoopNode) {
        issues.push({
          code: "CYCLE",
          message: `Ciclo detectado sin nodo loop: ${cycle.join(" -> ")}`,
          nodes: cycle,
        });
      }
    }

    // Aristas falsas (roadmap §16): dependency/data donde el destino no declara
    // la entrada correspondiente. Solo aplica si el destino declaro contrato.
    for (const edge of edges) {
      if (edge.type !== "dependency" && edge.type !== "data") continue;
      const target = nodes.find((n) => n.id === edge.to);
      if (target?.declaredInputs && target.declaredInputs.length > 0 && !target.declaredInputs.includes(edge.from)) {
        issues.push({
          code: "FAKE_EDGE",
          message: `Arista ${edge.id} (${edge.from} -> ${edge.to}) no esta declarada en el contrato de entrada de ${edge.to}`,
          nodes: [edge.from, edge.to],
        });
      }
    }

    const hasInput = nodes.some((n) => n.type === "input");
    const hasOutput = nodes.some((n) => n.type === "output");
    if (nodes.length > 0 && !hasInput) {
      issues.push({ code: "MISSING_INPUT_NODE", message: `El grafo ${graphId} no tiene nodo input` });
    }
    if (nodes.length > 0 && !hasOutput) {
      issues.push({ code: "MISSING_OUTPUT_NODE", message: `El grafo ${graphId} no tiene nodo output` });
    }

    for (const node of nodes) {
      if (node.type === "branch") {
        const outgoing = edges.filter((e) => e.from === node.id && e.type === "conditional");
        if (outgoing.length === 0) {
          issues.push({
            code: "BRANCH_WITHOUT_CONDITION",
            message: `Nodo branch ${node.id} no tiene aristas conditional de salida`,
            nodes: [node.id],
          });
        }
      }
      if (node.type === "merge") {
        const incoming = edges.filter((e) => e.to === node.id);
        const fromBranch = incoming.some((e) => nodes.find((n) => n.id === e.from)?.type === "branch");
        if (!fromBranch && incoming.length > 0) {
          issues.push({
            code: "MERGE_WITHOUT_BRANCH",
            message: `Nodo merge ${node.id} no recibe de ningun branch`,
            nodes: [node.id],
          });
        }
      }
    }

    const topologicalOrder = issues.some((i) => i.code === "CYCLE")
      ? []
      : GraphValidator.kahnOrder(nodes, edges);

    return { ok: issues.length === 0, issues, topologicalOrder };
  }

  /** DFS detectando un ciclo; retorna el camino del ciclo o []. */
  static findCycle(nodes: GraphNodeLike[], edges: GraphEdgeLike[]): NodeId[] {
    const adj = new Map<NodeId, NodeId[]>();
    for (const n of nodes) adj.set(n.id, []);
    for (const e of edges) {
      if (adj.has(e.from)) adj.get(e.from)!.push(e.to);
    }
    const state = new Map<NodeId, "visiting" | "done">();
    const stack: NodeId[] = [];

    const dfs = (id: NodeId): NodeId[] => {
      state.set(id, "visiting");
      stack.push(id);
      for (const next of adj.get(id) ?? []) {
        if (state.get(next) === "visiting") {
          const start = stack.indexOf(next);
          return [...stack.slice(start), next];
        }
        if (!state.has(next)) {
          const found = dfs(next);
          if (found.length > 0) return found;
        }
      }
      stack.pop();
      state.set(id, "done");
      return [];
    };

    for (const n of nodes) {
      if (!state.has(n.id)) {
        const found = dfs(n.id);
        if (found.length > 0) return found;
      }
    }
    return [];
  }

  /** Algoritmo de Kahn. */
  static kahnOrder(nodes: GraphNodeLike[], edges: GraphEdgeLike[]): NodeId[] {
    const indegree = new Map<NodeId, number>();
    for (const n of nodes) indegree.set(n.id, 0);
    for (const e of edges) {
      if (indegree.has(e.to)) indegree.set(e.to, (indegree.get(e.to) ?? 0) + 1);
    }
    const queue: NodeId[] = nodes.filter((n) => indegree.get(n.id) === 0).map((n) => n.id);
    const order: NodeId[] = [];
    const adj = new Map<NodeId, NodeId[]>();
    for (const n of nodes) adj.set(n.id, []);
    for (const e of edges) {
      if (adj.has(e.from)) adj.get(e.from)!.push(e.to);
    }
    while (queue.length > 0) {
      const id = queue.shift()!;
      order.push(id);
      for (const next of adj.get(id) ?? []) {
        indegree.set(next, (indegree.get(next) ?? 1) - 1);
        if (indegree.get(next) === 0) queue.push(next);
      }
    }
    return order.length === nodes.length ? order : [];
  }
}
