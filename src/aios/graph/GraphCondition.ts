/**
 * GraphCondition — Graph Engineering Core (Fase 80, Tanda 5).
 *
 * Evaluador de condiciones para nodos branch/loop. NO usa `eval` ni `Function`:
 * implementa un subconjunto determinista y auditable de operadores.
 *
 * Sintaxis soportada:
 *   outputs.<nodeId> == "texto"        igualdad (comillas opcionales)
 *   outputs.<nodeId> != "texto"
 *   outputs.<nodeId> contains "texto"
 *   status.<nodeId> == "failed"
 *   outputs.<nodeId>.length > 10
 *   <expr> && <expr> | <expr> || <expr>
 *   !<expr>
 *
 * Referencia a una salida ausente: string vacio (""), por lo que las
 * comparaciones con "" son falsas salvo que se comparen contra "".
 */

export type ConditionContext = {
  outputs: Record<string, string | null>;
  statuses: Record<string, string>;
  iteration?: number;
};

type ComparisonOperator = "==" | "!=" | "contains" | ">" | "<" | ">=" | "<=";

const OPERATORS: ComparisonOperator[] = [">=", "<=", "==", "!=", "contains", ">", "<"];

function tokenize(expression: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  while (i < expression.length) {
    const char = expression[i];
    if (/\s/.test(char)) {
      i += 1;
      continue;
    }
    if (expression.startsWith("&&", i) || expression.startsWith("||", i)) {
      tokens.push(expression.slice(i, i + 2));
      i += 2;
      continue;
    }
    if (char === "(" || char === ")") {
      tokens.push(char);
      i += 1;
      continue;
    }
    if (char === "!") {
      if (expression.startsWith("!=", i)) {
        tokens.push("!=");
        i += 2;
        continue;
      }
      tokens.push("!");
      i += 1;
      continue;
    }
    if (char === '"' || char === "'") {
      const quote = char;
      let value = "";
      i += 1;
      while (i < expression.length && expression[i] !== quote) {
        value += expression[i];
        i += 1;
      }
      i += 1;
      tokens.push(JSON.stringify(value));
      continue;
    }
    let literal = "";
    while (i < expression.length && !/[\s()!]/.test(expression[i])) {
      literal += expression[i];
      i += 1;
    }
    tokens.push(literal);
  }
  return tokens;
}

function resolveOperand(token: string, context: ConditionContext): string {
  if (token.startsWith('"') || token.startsWith("'")) {
    try {
      return JSON.parse(token.startsWith('"') ? token : `"${token.slice(1, -1)}"`);
    } catch {
      return token.slice(1, -1);
    }
  }
  if (token === "true") return "true";
  if (token === "false") return "false";
  if (token.startsWith("outputs.")) {
    const path = token.slice("outputs.".length);
    if (path.endsWith(".length")) {
      const nodeId = path.slice(0, -".length".length);
      return String((context.outputs[nodeId] ?? "").length);
    }
    const value = context.outputs[path];
    return value ?? "";
  }
  if (token.startsWith("status.")) {
    return context.statuses[token.slice("status.".length)] ?? "pending";
  }
  if (token === "iteration") return String(context.iteration ?? 0);
  return token;
}

function compare(left: string, operator: ComparisonOperator, right: string): boolean {
  switch (operator) {
    case "==":
      return left === right;
    case "!=":
      return left !== right;
    case "contains":
      return left.includes(right);
    case ">":
      return Number(left) > Number(right);
    case "<":
      return Number(left) < Number(right);
    case ">=":
      return Number(left) >= Number(right);
    case "<=":
      return Number(left) <= Number(right);
  }
}

function evaluateTokens(tokens: string[], context: ConditionContext): boolean {
  let position = 0;

  function parseOr(): boolean {
    let value = parseAnd();
    while (tokens[position] === "||") {
      position += 1;
      const right = parseAnd();
      value = value || right;
    }
    return value;
  }

  function parseAnd(): boolean {
    let value = parseUnary();
    while (tokens[position] === "&&") {
      position += 1;
      const right = parseUnary();
      value = value && right;
    }
    return value;
  }

  function parseUnary(): boolean {
    if (tokens[position] === "!") {
      position += 1;
      return !parseUnary();
    }
    if (tokens[position] === "(") {
      position += 1;
      const value = parseOr();
      if (tokens[position] === ")") position += 1;
      return value;
    }
    const left = resolveOperand(tokens[position] ?? "", context);
    position += 1;
    const operatorToken = tokens[position];
    if (!operatorToken || !OPERATORS.includes(operatorToken as ComparisonOperator)) {
      // Operando sin comparador: truthiness sobre el literal.
      return left !== "" && left !== "false" && left !== "0";
    }
    position += 1;
    const right = resolveOperand(tokens[position] ?? "", context);
    position += 1;
    return compare(left, operatorToken as ComparisonOperator, right);
  }

  return parseOr();
}

export function evaluateCondition(expression: string, context: ConditionContext): boolean {
  if (!expression || !expression.trim()) return false;
  const tokens = tokenize(expression);
  if (tokens.length === 0) return false;
  // Rechazo explicito: una condicion con tokens de operador puros ("!", "&&",
  // "||") no es una expresion valida y debe evaluarse a falso.
  if (tokens.every((token) => token === "!" || token === "&&" || token === "||" || token === "(" || token === ")")) {
    return false;
  }
  try {
    const result = evaluateTokens(tokens, context);
    return typeof result === "boolean" ? result : false;
  } catch {
    return false;
  }
}
