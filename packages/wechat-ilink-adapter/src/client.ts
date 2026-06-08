import type { InboundMessage } from "@cwb/shared";
import { getUpdates, sendTextMessage } from "./api.js";
import { WechatAccountStore } from "./account-store.js";
import type {
  WechatAccountSession,
  WechatPollResult,
  WechatSendResult
} from "./types.js";

export class WechatIlinkClient {
  constructor(
    private readonly accountStore: WechatAccountStore,
    private readonly fetchImpl?: typeof fetch
  ) {}

  async requireSession(): Promise<WechatAccountSession> {
    const session = await this.accountStore.loadSession();
    if (!session) {
      throw new Error("No WeChat session is available. Run QR login first.");
    }
    return session;
  }

  async poll(): Promise<WechatPollResult> {
    const session = await this.requireSession();
    const cursor = await this.accountStore.loadCursor();
    const payload = await getUpdates(session, cursor, {
      ...(this.fetchImpl ? { fetchImpl: this.fetchImpl } : {})
    });
    const nextCursor = String(payload.get_updates_buf ?? cursor);
    await this.accountStore.saveCursor(nextCursor);

    return {
      cursor: nextCursor,
      messages: normalizeInboundMessages(payload.msgs ?? [])
    };
  }

  async sendText(toUserId: string, text: string): Promise<WechatSendResult> {
    const session = await this.requireSession();
    const payload = await sendTextMessage(session, toUserId, text, {
      ...(this.fetchImpl ? { fetchImpl: this.fetchImpl } : {})
    });
    return {
      messageId: typeof payload.msg_id === "string" ? payload.msg_id : null
    };
  }
}

function normalizeInboundMessages(rows: Array<Record<string, unknown>>): InboundMessage[] {
  return rows.flatMap((row) => {
    const msg = asRecord(row.msg);
    const text = asRecord(msg?.text);
    const content = typeof text?.content === "string" ? text.content.trim() : "";
    const senderId = typeof msg?.from_user_id === "string" ? msg.from_user_id : "";
    const messageId = typeof msg?.msg_id === "string" ? msg.msg_id : "";
    const createTime = typeof msg?.create_time === "number"
      ? new Date(msg.create_time * 1000).toISOString()
      : new Date().toISOString();

    if (!content || !senderId || !messageId) {
      return [];
    }

    return [{
      messageId,
      senderId,
      text: content,
      receivedAt: createTime
    }];
  });
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  return value as Record<string, unknown>;
}
