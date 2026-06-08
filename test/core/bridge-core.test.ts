import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { BridgeCoordinator } from "../../packages/bridge-core/src/index.js";
import { createLogger, createJsonStateStore, type InboundMessage } from "../../packages/shared/src/index.js";

test("BridgeCoordinator sends replies for allowed inbound messages", async () => {
  const sent: Array<{ toUserId: string; text: string }> = [];
  const message: InboundMessage = {
    messageId: "m-1",
    senderId: "wxid-nwj",
    text: "hello",
    receivedAt: new Date().toISOString()
  };

  const coordinator = BridgeCoordinator.fromStateDir({
    stateDir: await mkdtemp(path.join(os.tmpdir(), "cwb-core-")),
    logger: createLogger({ test: "bridge-core" }),
    policy: {
      allowedUsers: ["wxid-nwj"]
    },
    engine: {
      name: "test-engine",
      async respond(input) {
        return {
          text: `reply:${input.text}`
        };
      }
    },
    transport: {
      async poll() {
        return { messages: [message] };
      },
      async sendText(toUserId, text) {
        sent.push({ toUserId, text });
        return { messageId: "out-1" };
      }
    }
  });

  const processed = await coordinator.processOnce();

  assert.equal(processed, 1);
  assert.deepEqual(sent, [{
    toUserId: "wxid-nwj",
    text: "reply:hello"
  }]);
});

test("BridgeCoordinator ignores duplicate messages", async () => {
  const stateDir = await mkdtemp(path.join(os.tmpdir(), "cwb-core-dup-"));
  const stateStore = createJsonStateStore(stateDir);
  let sendCount = 0;

  const coordinator = new BridgeCoordinator({
    stateStore,
    logger: createLogger({ test: "bridge-core-dup" }),
    policy: {
      allowedUsers: []
    },
    engine: {
      name: "test-engine",
      async respond() {
        return { text: "reply" };
      }
    },
    transport: {
      async poll() {
        return {
          messages: [{
            messageId: "m-dup",
            senderId: "wxid-dup",
            text: "hello",
            receivedAt: new Date().toISOString()
          }]
        };
      },
      async sendText() {
        sendCount += 1;
        return { messageId: "out-1" };
      }
    }
  });

  await coordinator.processOnce();
  await coordinator.processOnce();

  assert.equal(sendCount, 1);
});

test("BridgeCoordinator skips disallowed users", async () => {
  let sendCount = 0;
  const coordinator = BridgeCoordinator.fromStateDir({
    stateDir: await mkdtemp(path.join(os.tmpdir(), "cwb-core-policy-")),
    logger: createLogger({ test: "bridge-core-policy" }),
    policy: {
      allowedUsers: ["wxid-allowed"]
    },
    engine: {
      name: "test-engine",
      async respond() {
        return { text: "reply" };
      }
    },
    transport: {
      async poll() {
        return {
          messages: [{
            messageId: "m-blocked",
            senderId: "wxid-blocked",
            text: "hello",
            receivedAt: new Date().toISOString()
          }]
        };
      },
      async sendText() {
        sendCount += 1;
        return { messageId: "out-1" };
      }
    }
  });

  const processed = await coordinator.processOnce();

  assert.equal(processed, 0);
  assert.equal(sendCount, 0);
});
