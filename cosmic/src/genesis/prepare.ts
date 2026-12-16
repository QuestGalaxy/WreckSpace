import { seedTerrain } from "./strata";

// Older WebViews and restrictive CSPs fall back to terrain() on the main thread.
export function prepareTerrain() {
  return new Promise<void>((resolve) => {
    let worker: Worker | undefined;
    function finish() {
      clearTimeout(timeout);
      worker?.terminate();
      resolve();
    }
    const timeout = setTimeout(finish, 2500);
    try {
      worker = new Worker(new URL("./strata.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.onmessage = ({ data }) => {
        if (data instanceof Int8Array && data.length === 64 ** 3)
          seedTerrain(data);
        finish();
      };
      worker.onerror = (e) => {
        e.preventDefault();
        finish();
      };
    } catch {
      finish();
    }
  });
}
