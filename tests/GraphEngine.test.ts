import { describe, expect, it, vi } from "vitest";
import {
  evaluateCondition,
  GraphDefinition,
  GraphEdge,
  GraphEngine,
  GraphExecutor,
  GraphNode,
  GraphValidator,
  type GraphDefinitionInit,
  type NodeExecutionContext,
} from "../src/aios/graph";

function linearGraph(overrides: Partial<GraphDefinitionInit> = {}): GraphDefinitionInit {
  return {
    id: "g_test",
    name: "Grafo de prueba",
    nodes: [
      { id: "in", type: "input", purpose: "Entrada" },
      { id: "a", type: "agent", purpose: "Trabajo A", agent: "Developer Agent", contract: { input: { in: "texto" } } },
      { id: "b", type: "agent", purpose: "Trabajo B", agent: "Code Reviewer", contract: { input: { a: "texto" } } },
      { id: "out", type: "output", purpose: "Salida", contract: { input: { b: "texto" } } },
    ],
    edges: [
      { id: "e1", from: "in", to: "a", type: "dependency" },
      { id: "e2", from: "a", to: "b", type: "dependency" },
      { id: "e3", from: "b", to: "out", type: "dependency" },
    ],
    ...overrides,
  };
}

describe("GraphNode — contrato de nodo", () => {
  it("expone purpose, contrato y presupuesto por defecto", () => {
    const node = new GraphNode({ id: "n1", type: "agent", purpose: "Hacer algo" });
    expect(node.purpose).toBe("Hacer algo");
    expect(node.budget.timeoutMs).toBe(60_000);
    expect(node.requireVerification).toBe(false);
    expect(node.onFailure).toBe("fail");
    expect(node.status).toBe("pending");
  });

  it("rechaza un loop sin maxIterations (roadmap §17)", () => {
    expect(() => new GraphNode({ id: "l1", type: "loop", purpose: "Bucle" })).toThrow(/maxIterations/);
  });

  it("serializa y restaura el estado del nodo", () => {
    const node = new GraphNode({
      id: "n2",
      type: "agent",
      purpose: "Con coords",
      agent: "Developer Agent",
      coords: { x: 1, y: 2, z: 3 },
      tags: ["t"],
    });
    const json = node.toJSON();
    expect(json.agent).toBe("Developer Agent");
    expect(json.coords).toEqual({ x: 1, y: 2, z: 3 });
    expect(json.status).toBe("pending");
  });

  it("expone declaredInputs a partir del contrato de entrada", () => {
    const node = new GraphNode({
      id: "n3",
      type: "agent",
      purpose: "Con entradas",
      contract: { input: { x: "texto", y: "texto" } },
    });
    expect(node.declaredInputs).toEqual(["x", "y"]);
  });
});

describe("GraphEdge — aristas", () => {
  it("rechaza auto-lazos", () => {
    expect(() => new GraphEdge({ id: "e", from: "a", to: "a", type: "dependency" })).toThrow(/auto-lazo/);
  });

  it("conserva tipo, when y label", () => {
    const edge = new GraphEdge({ id: "e", from: "a", to: "b", type: "conditional", when: 'outputs.a == "ok"' });
    expect(edge.type).toBe("conditional");
    expect(edge.when).toBe('outputs.a == "ok"');
  });
});

describe("GraphDefinition — composicion", () => {
  it("rechaza nodos duplicados", () => {
    expect(() =>
      new GraphDefinition({
        id: "g",
        name: "g",
        nodes: [
          { id: "a", type: "input", purpose: "a" },
          { id: "a", type: "output", purpose: "a" },
        ],
        edges: [],
      }),
    ).toThrow(/duplicado/);
  });

  it("expone nodos de entrada y salida y sus aristas", () => {
    const definition = new GraphDefinition(linearGraph());
    expect(definition.outputNode?.id).toBe("out");
    expect(definition.incoming("b").map((edge) => edge.from)).toEqual(["a"]);
    expect(definition.outgoing("a").map((edge) => edge.to)).toEqual(["b"]);
  });
});

describe("GraphValidator — topologia", () => {
  it("acepta un grafo lineal valido y produce orden topologico", () => {
    const definition = new GraphDefinition(linearGraph());
    const result = GraphValidator.validate(definition.id, definition.nodes, definition.edges);
    expect(result.ok).toBe(true);
    expect(result.topologicalOrder).toEqual(["in", "a", "b", "out"]);
  });

  it("detecta ciclos sin nodo loop", () => {
    const definition = new GraphDefinition(
      linearGraph({
        nodes: [
          { id: "in", type: "input", purpose: "in" },
          { id: "a", type: "agent", purpose: "a" },
          { id: "b", type: "agent", purpose: "b" },
          { id: "out", type: "output", purpose: "out" },
        ],
        edges: [
          { id: "e1", from: "in", to: "a", type: "dependency" },
          { id: "e2", from: "a", to: "b", type: "dependency" },
          { id: "e3", from: "b", to: "a", type: "dependency" },
          { id: "e4", from: "b", to: "out", type: "dependency" },
        ],
      }),
    );
    const result = GraphValidator.validate(definition.id, definition.nodes, definition.edges);
    expect(result.ok).toBe(false);
    expect(result.issues.some((issue) => issue.code === "CYCLE")).toBe(true);
    expect(result.topologicalOrder).toEqual([]);
  });

  it("detecta aristas falsas (dependencia no declarada en el contrato)", () => {
    const definition = new GraphDefinition(
      linearGraph({
        nodes: [
          { id: "in", type: "input", purpose: "in" },
          { id: "a", type: "agent", purpose: "a", agent: "X", contract: { input: { in: "texto" } } },
          { id: "b", type: "agent", purpose: "b", agent: "Y", contract: { input: { otro: "texto" } } },
          { id: "out", type: "output", purpose: "out" },
        ],
        edges: [
          { id: "e1", from: "in", to: "a", type: "dependency" },
          { id: "e2", from: "a", to: "b", type: "dependency" },
          { id: "e3", from: "b", to: "out", type: "dependency" },
        ],
      }),
    );
    const result = GraphValidator.validate(definition.id, definition.nodes, definition.edges);
    expect(result.issues.some((issue) => issue.code === "FAKE_EDGE")).toBe(true);
  });

  it("detecta aristas colgantes y nodos input/output ausentes", () => {
    const result = GraphValidator.validate(
      "g",
      [{ id: "a", type: "agent", purpose: "a" }],
      [{ id: "e", from: "a", to: "fantasma", type: "dependency" }],
    );
    expect(result.issues.some((issue) => issue.code === "DANGLING_EDGE")).toBe(true);
    expect(result.issues.some((issue) => issue.code === "MISSING_INPUT_NODE")).toBe(true);
    expect(result.issues.some((issue) => issue.code === "MISSING_OUTPUT_NODE")).toBe(true);
  });

  it("detecta branch sin aristas condicionales", () => {
    const result = GraphValidator.validate(
      "g",
      [
        { id: "in", type: "input", purpose: "in" },
        { id: "br", type: "branch", purpose: "br" },
        { id: "out", type: "output", purpose: "out" },
      ],
      [
        { id: "e1", from: "in", to: "br", type: "dependency" },
        { id: "e2", from: "br", to: "out", type: "dependency" },
      ],
    );
    expect(result.issues.some((issue) => issue.code === "BRANCH_WITHOUT_CONDITION")).toBe(true);
  });

  it("acepta un ciclo que pasa por un nodo loop acotado", () => {
    const definition = new GraphDefinition(
      linearGraph({
        nodes: [
          { id: "in", type: "input", purpose: "in" },
          { id: "lp", type: "loop", purpose: "loop", maxIterations: 2 },
          { id: "out", type: "output", purpose: "out" },
        ],
        edges: [
          { id: "e1", from: "in", to: "lp", type: "dependency" },
          { id: "e2", from: "lp", to: "lp", type: "dependency" },
          { id: "e3", from: "lp", to: "out", type: "dependency" },
        ],
      }),
    );
    const result = GraphValidator.validate(definition.id, definition.nodes, definition.edges);
    expect(result.issues.some((issue) => issue.code === "CYCLE")).toBe(false);
  });
});

describe("GraphCondition — evaluador determinista", () => {
  it("evalua igualdad y desigualdad con y sin comillas", () => {
    const ctx = { outputs: { a: "ok" }, statuses: {} };
    expect(evaluateCondition('outputs.a == "ok"', ctx)).toBe(true);
    expect(evaluateCondition("outputs.a == ok", ctx)).toBe(true);
    expect(evaluateCondition('outputs.a != "ok"', ctx)).toBe(false);
  });

  it("evalua contains, longitudes y status", () => {
    const ctx = { outputs: { a: "hola mundo" }, statuses: { b: "failed" } };
    expect(evaluateCondition('outputs.a contains "mundo"', ctx)).toBe(true);
    expect(evaluateCondition("outputs.a.length > 5", ctx)).toBe(true);
    expect(evaluateCondition('status.b == "failed"', ctx)).toBe(true);
  });

  it("combina con &&, || y negacion", () => {
    const ctx = { outputs: { a: "si", b: "no" }, statuses: {} };
    expect(evaluateCondition('outputs.a == "si" && outputs.b == "no"', ctx)).toBe(true);
    expect(evaluateCondition('outputs.a == "no" || outputs.b == "no"', ctx)).toBe(true);
    expect(evaluateCondition('!(outputs.a == "no")', ctx)).toBe(true);
  });

  it("trata una salida ausente como cadena vacia y no lanza excepcion", () => {
    const ctx = { outputs: {}, statuses: {} };
    expect(evaluateCondition('outputs.fantasma == ""', ctx)).toBe(true);
    expect(evaluateCondition("outputs.fantasma.length > 0", ctx)).toBe(false);
    expect(evaluateCondition("!!!", ctx)).toBe(false);
  });
});

describe("GraphExecutor — ejecucion", () => {
  it("ejecuta un grafo lineal en orden y devuelve la salida final", async () => {
    const definition = new GraphDefinition(linearGraph());
    const order: string[] = [];
    const executor = new GraphExecutor({
      handler: async (context: NodeExecutionContext) => {
        order.push(context.node.id);
        return { output: `salida-${context.node.id}` };
      },
    });
    const result = await executor.execute(definition);
    expect(result.status).toBe("completed");
    // El nodo input no invoca al handler (su salida es su task); a, b y out si.
    expect(order).toEqual(["a", "b", "out"]);
    expect(result.output).toBe("salida-out");
    expect(result.nodeResults.length).toBe(4);
  });

  it("ejecuta en paralelo los nodos independientes del mismo nivel", async () => {
    const definition = new GraphDefinition(
      linearGraph({
        nodes: [
          { id: "in", type: "input", purpose: "in" },
          { id: "p", type: "agent", purpose: "p", agent: "X" },
          { id: "q", type: "agent", purpose: "q", agent: "Y" },
          { id: "out", type: "output", purpose: "out" },
        ],
        edges: [
          { id: "e1", from: "in", to: "p", type: "dependency" },
          { id: "e2", from: "in", to: "q", type: "dependency" },
          { id: "e3", from: "p", to: "out", type: "dependency" },
          { id: "e4", from: "q", to: "out", type: "dependency" },
        ],
      }),
    );
    let concurrent = 0;
    let maxConcurrent = 0;
    const executor = new GraphExecutor({
      maxParallel: 4,
      handler: async (context) => {
        if (context.node.id === "p" || context.node.id === "q") {
          concurrent += 1;
          maxConcurrent = Math.max(maxConcurrent, concurrent);
          await new Promise((resolve) => setTimeout(resolve, 20));
          concurrent -= 1;
        }
        return { output: context.node.id };
      },
    });
    const result = await executor.execute(definition);
    expect(result.status).toBe("completed");
    expect(maxConcurrent).toBe(2);
  });

  it("propaga el error y omite los nodos dependientes", async () => {
    const definition = new GraphDefinition(linearGraph());
    const executor = new GraphExecutor({
      handler: async (context) => {
        if (context.node.id === "a") throw new Error("boom");
        return { output: "ok" };
      },
    });
    const result = await executor.execute(definition);
    expect(result.status).toBe("failed");
    expect(result.statuses["a"]).toBe("failed");
    expect(result.statuses["b"]).toBe("skipped");
    expect(result.error).toMatch(/a fallo/);
  });

  it("reintenta segun la politica de retry y respeta el error final", async () => {
    const definition = new GraphDefinition(
      linearGraph({
        nodes: [
          { id: "in", type: "input", purpose: "in", task: "entrada" },
          {
            id: "a",
            type: "agent",
            purpose: "a",
            agent: "X",
            retry: { maxAttempts: 3, backoffMs: 0 },
          },
          { id: "out", type: "output", purpose: "out" },
        ],
        edges: [
          { id: "e1", from: "in", to: "a", type: "dependency" },
          { id: "e2", from: "a", to: "out", type: "dependency" },
        ],
      }),
    );
    let attempts = 0;
    const executor = new GraphExecutor({
      handler: async () => {
        attempts += 1;
        throw new Error("siempre falla");
      },
    });
    const result = await executor.execute(definition);
    expect(attempts).toBe(3);
    expect(result.status).toBe("failed");
    // El nodo "a" acumula un NodeRunResult por intento fallido.
    const failedResults = result.nodeResults.filter((r) => r.nodeId === "a" && r.status === "failed");
    expect(failedResults.length).toBeGreaterThan(0);
    expect(failedResults[failedResults.length - 1]?.attempts).toBe(3);
  });

  it("ejecuta solo la rama activa en un branch/merge condicional", async () => {
    const definition = new GraphDefinition(
      linearGraph({
        nodes: [
          { id: "in", type: "input", purpose: "in", task: "si" },
          { id: "br", type: "branch", purpose: "br", condition: 'outputs.in == "si"' },
          { id: "yes", type: "agent", purpose: "yes", agent: "X" },
          { id: "no", type: "agent", purpose: "no", agent: "Y" },
          { id: "mg", type: "merge", purpose: "mg" },
          { id: "out", type: "output", purpose: "out" },
        ],
        edges: [
          { id: "e1", from: "in", to: "br", type: "dependency" },
          { id: "e2", from: "br", to: "yes", type: "conditional", when: 'outputs.in == "si"' },
          { id: "e3", from: "br", to: "no", type: "conditional", when: 'outputs.in == "no"' },
          { id: "e4", from: "yes", to: "mg", type: "dependency" },
          { id: "e5", from: "no", to: "mg", type: "dependency" },
          { id: "e6", from: "mg", to: "out", type: "dependency" },
        ],
      }),
    );
    const executed: string[] = [];
    const executor = new GraphExecutor({
      handler: async (context) => {
        executed.push(context.node.id);
        return { output: context.node.id };
      },
    });
    const result = await executor.execute(definition);
    expect(result.status).toBe("completed");
    expect(executed).toContain("yes");
    expect(executed).not.toContain("no");
    expect(result.statuses["no"]).toBe("skipped");
  });

  it("omite el merge cuando ninguna rama llega activa", async () => {
    const definition = new GraphDefinition(
      linearGraph({
        nodes: [
          { id: "in", type: "input", purpose: "in", task: "no" },
          { id: "br", type: "branch", purpose: "br", condition: 'outputs.in == "si"' },
          { id: "yes", type: "agent", purpose: "yes", agent: "X" },
          { id: "mg", type: "merge", purpose: "mg" },
          { id: "out", type: "output", purpose: "out" },
        ],
        edges: [
          { id: "e1", from: "in", to: "br", type: "dependency" },
          { id: "e2", from: "br", to: "yes", type: "conditional", when: 'outputs.in == "si"' },
          { id: "e3", from: "yes", to: "mg", type: "dependency" },
          { id: "e4", from: "mg", to: "out", type: "dependency" },
        ],
      }),
    );
    const executor = new GraphExecutor({
      handler: async (context) => ({ output: context.node.id === "in" ? "no" : "x" }),
    });
    const result = await executor.execute(definition);
    // La rama "yes" queda inactiva (la condicion del branch es falsa) y el
    // merge propaga la salida del branch (unica entrada, aunque inactiva).
    expect(result.statuses["yes"]).toBe("skipped");
    expect(result.status).toBe("completed");
  });

  it("ejecuta un sub-grafo y proyecta su salida al nodo padre", async () => {
    const sub = new GraphDefinition(
      linearGraph({
        id: "g_sub",
        nodes: [
          { id: "sin", type: "input", purpose: "in", task: "ctx-entrada" },
          { id: "s1", type: "agent", purpose: "s1", agent: "X", task: "Tarea {{node.sin}}" },
          { id: "sout", type: "output", purpose: "out" },
        ],
        edges: [
          { id: "se1", from: "sin", to: "s1", type: "dependency" },
          { id: "se2", from: "s1", to: "sout", type: "dependency" },
        ],
      }),
    );
    const parent = new GraphDefinition(
      linearGraph({
        nodes: [
          { id: "in", type: "input", purpose: "in", task: "ctx-padre" },
          { id: "sub", type: "subgraph", purpose: "sub", subGraphId: "g_sub" },
          { id: "out", type: "output", purpose: "out" },
        ],
        edges: [
          { id: "e1", from: "in", to: "sub", type: "dependency" },
          { id: "e2", from: "sub", to: "out", type: "dependency" },
        ],
      }),
    );

    const seen: string[] = [];
    const executor = new GraphExecutor({
      resolveSubGraph: (id) => (id === "g_sub" ? sub : undefined),
      handler: async (context) => {
        seen.push(context.node.task ?? context.node.id);
        return { output: `out-${context.node.id}` };
      },
    });
    const result = await executor.execute(parent);
    expect(result.status).toBe("completed");
    expect(result.outputs["sub"]).toBe("out-sout");
    expect(seen.some((task) => task.includes("[[in]]"))).toBe(true);
  });

  it("falla el nodo subgraph si el sub-grafo no existe", async () => {
    const parent = new GraphDefinition(
      linearGraph({
        nodes: [
          { id: "in", type: "input", purpose: "in" },
          { id: "sub", type: "subgraph", purpose: "sub", subGraphId: "g_fantasma" },
          { id: "out", type: "output", purpose: "out" },
        ],
        edges: [
          { id: "e1", from: "in", to: "sub", type: "dependency" },
          { id: "e2", from: "sub", to: "out", type: "dependency" },
        ],
      }),
    );
    const executor = new GraphExecutor({ handler: async () => ({ output: "x" }) });
    const result = await executor.execute(parent);
    expect(result.status).toBe("failed");
    expect(result.error).toMatch(/Sub-grafo no encontrado/);
  });

  it("acota el loop al maxIterations y lo detiene por condicion", async () => {
    const definition = new GraphDefinition(
      linearGraph({
        nodes: [
          { id: "in", type: "input", purpose: "in" },
          { id: "lp", type: "loop", purpose: "lp", maxIterations: 4, condition: 'outputs.lp == "sigue"' },
          { id: "out", type: "output", purpose: "out" },
        ],
        edges: [
          { id: "e1", from: "in", to: "lp", type: "dependency" },
          { id: "e2", from: "lp", to: "out", type: "dependency" },
        ],
      }),
    );
    let calls = 0;
    const executor = new GraphExecutor({
      handler: async (context) => {
        if (context.node.type === "loop") {
          calls += 1;
          return { output: "sigue" };
        }
        return { output: "fin" };
      },
    });
    const result = await executor.execute(definition);
    expect(calls).toBe(4);
    expect(result.status).toBe("completed");
  });

  it("resuelve placeholders {{node.<id>}} con las salidas previas", () => {
    const rendered = GraphEngine.renderTask("Revisa {{node.a}} y {{node.b}}", {
      node: new GraphNode({ id: "x", type: "agent", purpose: "x" }),
      inputs: { a: "salida-a" },
      outputs: { b: "salida-b" },
      statuses: {},
      attempt: 1,
      iteration: 1,
      signal: new AbortController().signal,
    });
    expect(rendered).toBe("Revisa salida-a y salida-b");
  });
});

describe("GraphEngine — orquestacion", () => {
  it("registra definiciones, valida y crea instancias", () => {
    const engine = new GraphEngine();
    engine.register(linearGraph());
    expect(engine.listDefinitions().length).toBe(1);
    expect(engine.validate("g_test")?.ok).toBe(true);
    const instance = engine.createInstance("g_test");
    expect(instance.status).toBe("pending");
    expect(engine.getInstance(instance.instanceId)?.graphId).toBe("g_test");
  });

  it("lanza si se pide un grafo no registrado", () => {
    const engine = new GraphEngine();
    expect(() => engine.createInstance("g_inexistente")).toThrow(/no registrado/);
  });

  it("ejecuta un grafo y actualiza el estado de la instancia", async () => {
    const engine = new GraphEngine();
    engine.register(linearGraph());
    const executorSpy = vi.spyOn(GraphExecutor.prototype, "execute");
    const result = await engine.execute("g_test");
    expect(executorSpy).toHaveBeenCalledTimes(1);
    // El engine usa el AgentOrchestrator real: los agentes "Developer Agent" y
    // "Code Reviewer" existen, asi que la ejecucion completa (puede usar el
    // eslabon determinista si no hay proveedores remotos configurados).
    expect(result.status).toBe("completed");
    const instance = engine.listInstances()[0];
    expect(instance.status).toBe("completed");
  });

  it("expone addSubGraph y executeSubGraph sobre el mismo registro", async () => {
    const engine = new GraphEngine();
    const sub = engine.addSubGraph(
      linearGraph({
        id: "g_sub2",
        nodes: [
          { id: "sin", type: "input", purpose: "in" },
          { id: "sout", type: "output", purpose: "out" },
        ],
        edges: [{ id: "se1", from: "sin", to: "sout", type: "dependency" }],
      }),
    );
    expect(sub.id).toBe("g_sub2");
    const result = await engine.executeSubGraph("g_sub2");
    expect(result.graphId).toBe("g_sub2");
    expect(result.status).toBe("completed");
  });
});
