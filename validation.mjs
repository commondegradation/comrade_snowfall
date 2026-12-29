import * as acorn from "acorn";

export function validateSource(filePath, source) {
  const extension = filePath.split(".").at(-1).toLowerCase();
  if (extension === "json") {
    JSON.parse(source);
    return "json";
  }
  if (extension === "js" || extension === "mjs") {
    acorn.parse(source, {
      ecmaVersion: "latest",
      sourceType: extension === "mjs" ? "module" : "script"
    });
    return "javascript";
  }
  throw new Error("Syntax checking supports .js, .mjs, and .json files.");
}
