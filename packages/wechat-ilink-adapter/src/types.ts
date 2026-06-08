import type { InboundMessage } from "@cwb/shared";

export const ILINK_BASE_URL = "https://ilinkai.weixin.qq.com";

export interface WechatAccountSession {
  accountId: string;
  token: string;
  baseUrl: string;
  userId: string;
  savedAt: string;
}

export interface WechatQrCode {
  qrcode: string;
  qrcodeImageContent: string;
}

export interface WechatPollResult {
  cursor: string;
  messages: InboundMessage[];
}

export interface WechatSendResult {
  messageId: string | null;
}
