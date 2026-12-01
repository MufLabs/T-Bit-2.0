/**
 * GraphDefinition — Graph Engineering Core (Fase 80, Tanda 5).
 *
 * Definicion declarativa de un grafo de ejecucion (composicion): conjunto de
 * nodos y aristas. Las definiciones son inmutables en runtime; la ejecucion
 * produce "instancias" con estado por nodo.
 */

import { GraphEdge, type GraphEdgeInit } from "./GraphEdge";
import { GraphNode, type GraphNodeInit } from "./GraphNode";
import type { GraphId, NodeId } from "./GraphTypes";

export type GraphDefinitionInit = {
  id: GraphId;
  name: string;
  description?: string;
  nodes: GraphNodeInit[];
  edges: GraphEdgeInit[];
  /** Version semantica del grafo; permite invalidar instancias cacheadas. */
  version?: string;
};

export class GraphDefinition {
  readonly id: GraphId;
  readonly name: string;
  readonly description?: string;
  readonly version: string;
  readonly nodes: GraphNode[];
  readonly edges: GraphEdge[];

  constructor(init: GraphDefinitionInit) {
    this.id = init.id;
    this.name = init.name;
    this.description = init.description;
    this.version = init.version ?? "1.0.0";
    this.nodes = init.nodes.map((node) => new GraphNode(node));
    this.edges = init.edges.map((edge) => {
      const fromNode = init.nodes.find((node) => node.id === edge.from);
      const isLoopSelfEdge = fromNode?.type === "loop" && edge.from === edge.to;
      return new GraphEdge(edge, isLoopSelfEdge);
    });
    this.assertUniqueIds();
  }

  private assertUniqueIds(): void {
    const nodeIds = new Set<NodeId>();
    for (const node of this.nodes) {
      if (nodeIds.has(node.id)) {
        throw new Error(`Grafo ${this.id}: nodo duplicado ${node.id}`);
      }
      nodeIds.add(node.id);
    }
    const edgeIds = new Set<string>();
    for (const edge of this.edges) {
      if (edgeIds.has(edge.id)) {
        throw new Error(`Grafo ${this.id}: arista duplicada ${edge.id}`);
      }
      edgeIds.add(edge.id);
    }
  }

  getNode(id: NodeId): GraphNode | undefined {
    return this.nodes.find((node) => node.id === id);
  }

  getEdge(id: string): GraphEdge | undefined {
    return this.edges.find((edge) => edge.id === id);
  }

  /** Aristas entrantes de un nodo. */
  incoming(id: NodeId): GraphEdge[] {
    return this.edges.filter((edge) => edge.to === id);
  }

  /** Aristas salientes de un nodo. */
  outgoing(id: NodeId): GraphEdge[] {
    return this.edges.filter((edge) => edge.from === id);
  }

  /** Nodo de salida final del grafo (contrato de la composicion). */
  get outputNode(): GraphNode | undefined {
    return this.nodes.find((node) => node.type === "output");
  }

  toJSON(): GraphDefinitionInit & { version: string } {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      version: this.version,
      nodes: this.nodes.map((node) => node.toJSON()),
      edges: this.edges.map((edge) => edge.toJSON()),
    };
  }
}
