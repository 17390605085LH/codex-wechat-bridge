import { withRetry } from "@cwb/shared";
import { ILINK_BASE_URL, type WechatAccountSession, type WechatQrCode } from "./types.js";

interface WechatApiOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

interface QrStatusPayload {
  status?: string;
  redirect_host?: string;
  ilink_bot_id?: string;
  bot_token?: string;
  baseurl?: string;
  ilink_user_id?: string;
}

interface UpdatesPayload {
  ret?: number;
  get_updates_buf?: string;
  msgs?: Array<Record<string, unknown>>;
}

interface SendPayload {
  ret?: number;
  msg_id?: string;
}

export async function getBotQrCode(options: WechatApiOptions = {}): Promise<WechatQrCode> {
  const payload = await requestJson<{
    qrcode?: string;
    qrcode_img_content?: string;
  }>({
    baseUrl: options.baseUrl ?? ILINK_BASE_URL,
    path: "/ilink/bot/get_bot_qrcode?bot_type=3",
    method: "GET",
    ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {})
  });

  return {
    qrcode: String(payload.qrcode ?? ""),
    qrcodeImageContent: String(payload.qrcode_img_content ?? "")
  };
}

export async function getQrCodeStatus(
  qrcode: string,
  options: WechatApiOptions = {}
): Promise<QrStatusPayload> {
  return requestJson<QrStatusPayload>({
    baseUrl: options.baseUrl ?? ILINK_BASE_URL,
    path: `/ilink/bot/get_qrcode_status?qrcode=${encodeURIComponent(qrcode)}`,
    method: "GET",
    ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {})
  });
}

export async function getUpdates(
  session: WechatAccountSession,
  cursor: string,
  options: WechatApiOptions = {}
): Promise<UpdatesPayload> {
  return requestJson<UpdatesPayload>({
    baseUrl: session.baseUrl,
    path: "/ilink/bot/getupdates",
    token: session.token,
    method: "POST",
    body: {
      get_updates_buf: cursor,
      base_info: {
        channel_version: "2.2.0"
      }
    },
    ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {})
  });
}

export async function sendTextMessage(
  session: WechatAccountSession,
  toUserId: string,
  text: string,
  options: WechatApiOptions = {}
): Promise<SendPayload> {
  return requestJson<SendPayload>({
    baseUrl: session.baseUrl,
    path: "/ilink/bot/sendmessage",
    token: session.token,
    method: "POST",
    body: {
      msg: {
        to_user_id: toUserId,
        text: {
          content: text
        }
      },
      base_info: {
        channel_version: "2.2.0"
      }
    },
    ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {})
  });
}

interface RequestJsonOptions {
  baseUrl: string;
  path: string;
  method: "GET" | "POST";
  token?: string;
  body?: Record<string, unknown>;
  fetchImpl?: typeof fetch;
}

async function requestJson<T>(options: RequestJsonOptions): Promise<T> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const url = new URL(options.path, options.baseUrl).toString();
  const body = options.body ? JSON.stringify(options.body) : undefined;

  return withRetry(async () => {
    const response = await fetchImpl(url, {
      method: options.method,
      headers: {
        "Content-Type": "application/json",
        ...(options.token ? {
          Authorization: options.token,
          AuthorizationType: "ilink_bot_token"
        } : {})
      },
      ...(body ? { body } : {})
    });

    if (!response.ok) {
      throw new Error(`WeChat iLink request failed: ${response.status} ${response.statusText}`);
    }

    return response.json() as Promise<T>;
  }, 3, 250);
}
