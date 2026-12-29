const functions = {
  sqrt: Math.sqrt,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  abs: Math.abs,
  log: Math.log10,
  ln: Math.log
};

export function evaluateExpression(source) {
  if (typeof source !== "string" || source.length > 256) throw new Error("Invalid expression");
  const values = [];
  const pattern = /(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|pi|sqrt|sin|cos|tan|abs|log|ln|e|[()+\-*/^]/iy;
  let position = 0;
  while (position < source.length) {
    if (/\s/.test(source[position])) {
      position += 1;
      continue;
    }
    pattern.lastIndex = position;
    const match = pattern.exec(source);
    if (!match) throw new Error("Invalid token");
    values.push(match[0].toLowerCase());
    if (values.length > 128) throw new Error("Expression is too complex");
    position = pattern.lastIndex;
  }
  if (!values.length) throw new Error("Empty expression");

  let index = 0;
  const peek = () => values[index];
  const take = () => values[index++];
  const parseSum = () => {
    let value = parseProduct();
    while (peek() === "+" || peek() === "-") {
      const operator = take();
      const right = parseProduct();
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  };
  const parseProduct = () => {
    let value = parseUnary();
    while (peek() === "*" || peek() === "/") {
      const operator = take();
      const right = parseUnary();
      value = operator === "*" ? value * right : value / right;
    }
    return value;
  };
  const parseUnary = () => {
    if (peek() === "+" || peek() === "-") {
      const operator = take();
      const value = parseUnary();
      return operator === "-" ? -value : value;
    }
    return parsePower();
  };
  const parsePower = () => {
    const value = parsePrimary();
    if (peek() === "^") {
      take();
      return value ** parseUnary();
    }
    return value;
  };
  const parsePrimary = () => {
    const token = take();
    if (token === "(") {
      const value = parseSum();
      if (take() !== ")") throw new Error("Missing closing parenthesis");
      return value;
    }
    if (Object.hasOwn(functions, token)) {
      if (take() !== "(") throw new Error("Expected function arguments");
      const value = parseSum();
      if (take() !== ")") throw new Error("Missing closing parenthesis");
      return functions[token](value);
    }
    if (token === "pi") return Math.PI;
    if (token === "e") return Math.E;
    if (token && /^\d|^\./.test(token)) return Number(token);
    throw new Error("Expected a value");
  };

  const result = parseSum();
  if (index !== values.length) throw new Error("Unexpected token");
  return result;
}
