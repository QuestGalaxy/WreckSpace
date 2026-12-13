import fs from "node:fs";
export const evidence = process.env.V12
  ? "artifacts/v12/classic/"
  : process.env.V8
    ? "artifacts/v8/classic/"
    : process.env.LIVE
      ? "artifacts/v6/"
      : "artifacts/";
fs.mkdirSync(evidence + "raw", { recursive: true });
export function gameURL() {
  return (
    process.env.URL || fs.readFileSync(evidence + "url.txt", "utf8").trim()
  );
}
