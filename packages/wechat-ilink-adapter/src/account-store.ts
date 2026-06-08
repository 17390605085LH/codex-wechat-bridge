import { createJsonStateStore, type JsonStateStore } from "@cwb/shared";
import type { WechatAccountSession } from "./types.js";

interface WechatStateSnapshot {
  account: WechatAccountSession | null;
  cursor: string;
}

const DEFAULT_STATE: WechatStateSnapshot = {
  account: null,
  cursor: ""
};

export class WechatAccountStore {
  constructor(
    private readonly stateStore: JsonStateStore,
    private readonly filename = "wechat-account.json"
  ) {}

  static fromStateDir(stateDir: string) {
    return new WechatAccountStore(createJsonStateStore(stateDir));
  }

  async loadState(): Promise<WechatStateSnapshot> {
    return this.stateStore.read(this.filename, DEFAULT_STATE);
  }

  async saveSession(session: Omit<WechatAccountSession, "savedAt">): Promise<WechatAccountSession> {
    const nextSession: WechatAccountSession = {
      ...session,
      savedAt: new Date().toISOString()
    };

    const current = await this.loadState();
    await this.stateStore.write(this.filename, {
      ...current,
      account: nextSession
    });

    return nextSession;
  }

  async loadSession(): Promise<WechatAccountSession | null> {
    const state = await this.loadState();
    return state.account;
  }

  async loadCursor(): Promise<string> {
    const state = await this.loadState();
    return state.cursor;
  }

  async saveCursor(cursor: string): Promise<void> {
    const current = await this.loadState();
    await this.stateStore.write(this.filename, {
      ...current,
      cursor
    });
  }
}
