import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { searchUrl } from "../public/api.js";

let child: ChildProcess;
let base: string;
let tempDir: string;
let logs = "";

describe("Search API / Regression: parameter key mismatch", () => {
  beforeAll(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "search-test-"));
    child = spawn(process.execPath, ["src/server.ts"], {
      env: {
        ...process.env,
        DATA_DIR: tempDir,
        PORT: "0",
        HOST: "127.0.0.1",
        RELEASE: "test-sha",
        RUN_ID: "test-run",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });

    child.stderr?.on("data", (chunk) => {
      logs += chunk.toString();
    });

    const ready = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error(`Server startup timed out. Logs:\n${logs}`)),
        10000,
      );
      child.once("exit", (code) => {
        clearTimeout(timer);
        reject(
          new Error(`Server exited unexpectedly with code ${code} before ready. Logs:\n${logs}`),
        );
      });
      child.stdout?.on("data", (chunk) => {
        const lines = chunk.toString().trim().split("\n");
        for (const line of lines) {
          try {
            const msg = JSON.parse(line);
            if (msg.listening && typeof msg.listening.port === "number") {
              base = `http://127.0.0.1:${msg.listening.port}`;
              clearTimeout(timer);
              resolve();
              break;
            }
          } catch {}
        }
      });
    });

    await ready;
  });

  afterAll(async () => {
    if (child && child.exitCode === null) {
      const exited = once(child, "exit");
      child.kill("SIGTERM");
      await exited;
    }
    if (tempDir) await rm(tempDir, { recursive: true, force: true });
  });

  test("returns products matching existing substring query case-insensitively", async () => {
    // The known catalog has products with names:
    // 1: "Книга об архитектуре"
    // 2: "Блокнот инженера"
    // 3: "Кружка разработчика"
    // We choose query with substring "книга" which should match product id 1 only.
    const term = "книга";
    const url = base + searchUrl(term);
    const response = await fetch(url);
    const data: { products?: Array<{ id: number; name: string }> } = await response.json();
    const products = data.products ?? [];
    const ids = products.map((p) => p.id).sort((a, b) => a - b);

    // The expected matching product id is [1] only
    expect(ids).toEqual([1]);
  });
});
