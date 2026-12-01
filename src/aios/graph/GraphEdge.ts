/**
 * GraphEdge — Graph Engineering Core (Fase 80, Tanda 5).
 *
 * Arista del grafo de ejecucion. Cada arista debe representar una dependencia
 * REAL (roadmap §16): "si el nodo A no ejecutara, ¿B podria ejecutar
 * correctamente sin la salida de A?". Si la respuesta es si, la arista es
 * innecesaria.
 */

import type { EdgeId, EdgeType, NodeId } from "./GraphTypes";

export type GraphEdgeInit = {
  id: EdgeId;
  from: NodeId;
  to: NodeId;
  type: EdgeType;
  /** Para aristas conditional: valor esperado de la condicion del branch origen. */
  when?: string;
  /** Etiqueta para UI. */
  label?: string;
};

export class GraphEdge {
  readonly id: EdgeId;
  readonly from: NodeId;
  readonly to: NodeId;
  readonly type: EdgeType;
  readonly when?: string;
  readonly label?: string;

  constructor(init: GraphEdgeInit, allowSelfLoop = false) {
    if (init.from === init.to && !allowSelfLoop) {
      throw new Error(`Arista ${init.id}: no se permiten auto-lazos (${init.from})`);
    }
    this.id = init.id;
    this.from = init.from;
    this.to = init.to;
    this.type = init.type;
    this.when = init.when;
    this.label = init.label;
  }

  toJSON(): GraphEdgeInit {
    return { id: this.id, from: this.from, to: this.to, type: this.type, when: this.when, label: this.label };
  }
}
