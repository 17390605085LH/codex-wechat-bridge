import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { WechatAccountStore } from "../../packages/wechat-ilink-adapter/src/account-store.js";
import { WechatIlinkClient } from "../../packages/wechat-ilink-adapter/src/client.js";
import { runWechatQrLogin } from "../../packages/wechat-ilink-adapter/src/qr-login.js";

test("runWechatQrLogin saves confirmed session", async () => {
  const stateDir = await mkdtemp(path.join(os.tmpdir(), "cwb-wechat-login-"));
  const accountStore = WechatAccountStore.fromStateDir(stateDir);
  const responses = [
    {
      qrcode: "qr-1",
      qrcode_img_content: "data:image/png;base64,abc"
    },
    {
      status: "wait"
    },
    {
      status: "confirmed",
      ilink_bot_id: "bot-1",
      bot_token: "token-1",
      baseurl: "https://redirected.example.com",
      ilink_user_id: "user-1"
    }
  ];

  const session = await runWechatQrLogin({
    accountStore,
    fetchImpl: async () => {
      const next = responses.shift();
      return new Response(JSON.stringify(next), {
        status: 200,
        headers: {
          "Content-Type": "application/json"
        }
      });
    },
    sleep: async () => {}
  });

  assert.ok(session);
  assert.equal(session?.accountId, "bot-1");
  assert.equal((await accountStore.loadSession())?.token, "token-1");
});

test("WechatIlinkClient poll normalizes text messages and persists cursor", async () => {
  const stateDir = await mkdtemp(path.join(os.tmpdir(), "cwb-wechat-poll-"));
  const accountStore = WechatAccountStore.fromStateDir(stateDir);
  await accountStore.saveSession({
    accountId: "bot-1",
    token: "token-1",
    baseUrl: "https://ilink.example.com",
    userId: "user-1"
  });
  await accountStore.saveCursor("cursor-0");

  const client = new WechatIlinkClient(accountStore, async () => {
    return new Response(JSON.stringify({
      get_updates_buf: "cursor-1",
      msgs: [
        {
          msg: {
            msg_id: "m-1",
            from_user_id: "wxid-alice",
            create_time: 1_717_840_000,
            text: {
              content: "hello"
            }
          }
        },
        {
          msg: {
            msg_id: "m-2",
            from_user_id: "wxid-bob"
          }
        }
      ]
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json"
      }
    });
  });

  const result = await client.poll();

  assert.equal(result.cursor, "cursor-1");
  assert.equal(result.messages.length, 1);
  assert.equal(result.messages[0]?.senderId, "wxid-alice");
  assert.equal(await accountStore.loadCursor(), "cursor-1");
});

test("WechatIlinkClient sendText forwards message and returns message id", async () => {
  const stateDir = await mkdtemp(path.join(os.tmpdir(), "cwb-wechat-send-"));
  const accountStore = WechatAccountStore.fromStateDir(stateDir);
  await accountStore.saveSession({
    accountId: "bot-1",
    token: "token-1",
    baseUrl: "https://ilink.example.com",
    userId: "user-1"
  });

  let requestBody = "";
  const client = new WechatIlinkClient(accountStore, async (_input, init) => {
    requestBody = String(init?.body ?? "");
    return new Response(JSON.stringify({
      msg_id: "server-msg-1"
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json"
      }
    });
  });

  const result = await client.sendText("wxid-nwj", "今天天气真好");

  assert.equal(result.messageId, "server-msg-1");
  assert.match(requestBody, /wxid-nwj/);
  assert.match(requestBody, /今天天气真好/);
});
