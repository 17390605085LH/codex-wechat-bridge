import type { Logger } from "@cwb/shared";
import { createLogger } from "@cwb/shared";
import { WechatAccountStore } from "./account-store.js";
import { getBotQrCode, getQrCodeStatus } from "./api.js";
import { ILINK_BASE_URL, type WechatAccountSession, type WechatQrCode } from "./types.js";

export interface WechatQrLoginOptions {
  accountStore: WechatAccountStore;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  pollIntervalMs?: number;
  logger?: Logger;
  onQrCode?: (qrCode: WechatQrCode) => Promise<void> | void;
  sleep?: (ms: number) => Promise<void>;
}

export async function runWechatQrLogin(
  options: WechatQrLoginOptions
): Promise<WechatAccountSession | null> {
  const logger = options.logger ?? createLogger({ package: "wechat-ilink-adapter" });
  const timeoutMs = options.timeoutMs ?? 180_000;
  const pollIntervalMs = options.pollIntervalMs ?? 1_000;
  const sleep = options.sleep ?? defaultSleep;
  const deadline = Date.now() + timeoutMs;

  let currentBaseUrl = ILINK_BASE_URL;
  let qrCode = await getBotQrCode({
    baseUrl: currentBaseUrl,
    ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {})
  });

  await options.onQrCode?.(qrCode);
  logger.log("info", "wechat qr code created", { qrcode: qrCode.qrcode });

  while (Date.now() < deadline) {
    const status = await getQrCodeStatus(qrCode.qrcode, {
      baseUrl: currentBaseUrl,
      ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {})
    });

    if (status.status === "scaned_but_redirect" && status.redirect_host) {
      currentBaseUrl = `https://${status.redirect_host}`;
    }

    if (status.status === "expired") {
      currentBaseUrl = ILINK_BASE_URL;
      qrCode = await getBotQrCode({
        baseUrl: currentBaseUrl,
        ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {})
      });
      await options.onQrCode?.(qrCode);
      logger.log("info", "wechat qr code refreshed", { qrcode: qrCode.qrcode });
      await sleep(pollIntervalMs);
      continue;
    }

    if (status.status === "confirmed" && status.ilink_bot_id && status.bot_token) {
      const session = await options.accountStore.saveSession({
        accountId: status.ilink_bot_id,
        token: status.bot_token,
        baseUrl: status.baseurl ?? currentBaseUrl,
        userId: status.ilink_user_id ?? ""
      });
      logger.log("info", "wechat qr login confirmed", { accountId: session.accountId });
      return session;
    }

    await sleep(pollIntervalMs);
  }

  logger.log("warn", "wechat qr login timed out");
  return null;
}

function defaultSleep(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}
