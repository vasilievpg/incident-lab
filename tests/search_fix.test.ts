import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempDisposable } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { expect, test } from "vitest";
import { searchUrl } from "../public/api.js";

test("search returns matching product identities for known items", async () => {
  await using dir = await mkdtempDisposable(join(tmpdir(), "incident-lab-search-"));
  const child = spawn(process.execPath, ["src/server.ts"], {
    env: {
      DATA_DIR: dir.path,
      HOST: "127.0.0.1",
      PORT: "0",
      RELEASE: "test-sha",
      RUN_ID: "search",
    },
    stdio: ["ignore", "pipe", "inherit"],
    timeout: 10000,
    killSignal: "SIGKILL",
  });
  const stopped = once(child, "close");
  try {
    const lines = createInterface({ input: child.stdout });
    const [line] = await once(lines, "line", { signal: AbortSignal.timeout(8000) });
    const { address, port } = JSON.parse(line).listening;
    const base = `http://${address}:${port}`;
    const response = await fetch(new URL(searchUrl("Инженера"), base));
    const { products = [] } = await response.json();
    expect(products.map((product: { id: number }) => product.id)).toEqual([2]);
  } finally {
    child.kill("SIGTERM");
    await stopped;
  }
});
