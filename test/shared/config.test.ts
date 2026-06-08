import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  createJsonStateStore,
  createLogger,
  loadBridgeConfig,
  withRetry
} from "../../packages/shared/src/index.js";

test("loadBridgeConfig parses defaults and booleans", () => {
  const config = loadBridgeConfig({
    cwd: "/tmp/codex-wechat-bridge",
    env: {
      STATE_DIR: ".state",
      WECHAT_ALLOWED_USERS: " alice , bob ,,",
      WECHAT_GROUPS_ENABLED: "false",
      WECHAT_POLL_INTERVAL_MS: "5000",
      WECHAT_SEND_DELAY_MS: "900",
      CODEX_DESKTOP_ENABLED: "true"
    }
  });

  assert.equal(config.stateDir, "/tmp/codex-wechat-bridge/.state");
  assert.deepEqual(config.wechat.allowedUsers, ["alice", "bob"]);
  assert.equal(config.wechat.groupsEnabled, false);
  assert.equal(config.wechat.pollIntervalMs, 5000);
  assert.equal(config.wechat.sendDelayMs, 900);
  assert.equal(config.engines.codexDesktop.enabled, true);
  assert.equal(config.paths.sqlite, "/tmp/codex-wechat-bridge/.state/bridge.sqlite");
});

test("createJsonStateStore persists JSON payloads", async () => {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "cwb-state-"));
  const store = createJsonStateStore(tempDir);

  const empty = await store.read("offsets.json", { cursor: 0 });
  assert.deepEqual(empty, { cursor: 0 });

  await store.write("offsets.json", { cursor: 7 });

  const persisted = await store.read("offsets.json", { cursor: 0 });
  assert.deepEqual(persisted, { cursor: 7 });

  const raw = await readFile(path.join(tempDir, "offsets.json"), "utf8");
  assert.match(raw, /"cursor": 7/);
});

test("withRetry retries until success", async () => {
  let attempts = 0;
  const value = await withRetry(async () => {
    attempts += 1;
    if (attempts < 3) {
      throw new Error("temporary failure");
    }
    return "ok";
  }, 3, 0);

  assert.equal(value, "ok");
  assert.equal(attempts, 3);
});

test("createLogger child merges context", async () => {
  const output: string[] = [];
  const write = process.stdout.write.bind(process.stdout);

  process.stdout.write = ((chunk: string | Uint8Array) => {
    output.push(String(chunk));
    return true;
  }) as typeof process.stdout.write;

  try {
    const logger = createLogger({ service: "bridge" }).child({ component: "test" });
    logger.log("info", "hello", { attempt: 1 });
  } finally {
    process.stdout.write = write;
  }

  const record = JSON.parse(output.join("").trim()) as {
    level: string;
    message: string;
    context: Record<string, unknown>;
  };

  assert.equal(record.level, "info");
  assert.equal(record.message, "hello");
  assert.deepEqual(record.context, {
    service: "bridge",
    component: "test",
    attempt: 1
  });
});
