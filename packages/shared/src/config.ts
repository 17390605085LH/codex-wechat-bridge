import path from "node:path";
import { z } from "zod";

const envSchema = z.object({
  STATE_DIR: z.string().default(".state"),
  WECHAT_ALLOWED_USERS: z.string().default(""),
  WECHAT_GROUPS_ENABLED: z.string().default("false"),
  WECHAT_POLL_INTERVAL_MS: z.coerce.number().int().positive().default(3000),
  WECHAT_SEND_DELAY_MS: z.coerce.number().int().nonnegative().default(1200),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default("gpt-5.4"),
  CODEX_DESKTOP_ENABLED: z.string().default("true")
});

export interface BridgeConfig {
  stateDir: string;
  wechat: {
    allowedUsers: string[];
    groupsEnabled: boolean;
    pollIntervalMs: number;
    sendDelayMs: number;
  };
  engines: {
    codexDesktop: { enabled: boolean };
    openai: { apiKey: string | null; model: string };
  };
  paths: {
    stateDir: string;
    sqlite: string;
    accountSession: string;
    offsets: string;
  };
}

export function loadBridgeConfig({
  cwd = process.cwd(),
  env = process.env
}: {
  cwd?: string;
  env?: Record<string, string | undefined>;
}): BridgeConfig {
  const parsed = envSchema.parse(env);
  const stateDir = path.resolve(cwd, parsed.STATE_DIR);

  return {
    stateDir,
    wechat: {
      allowedUsers: parsed.WECHAT_ALLOWED_USERS.split(",").map((value) => value.trim()).filter(Boolean),
      groupsEnabled: parsed.WECHAT_GROUPS_ENABLED === "true",
      pollIntervalMs: parsed.WECHAT_POLL_INTERVAL_MS,
      sendDelayMs: parsed.WECHAT_SEND_DELAY_MS
    },
    engines: {
      codexDesktop: { enabled: parsed.CODEX_DESKTOP_ENABLED !== "false" },
      openai: {
        apiKey: parsed.OPENAI_API_KEY ?? null,
        model: parsed.OPENAI_MODEL
      }
    },
    paths: {
      stateDir,
      sqlite: path.join(stateDir, "bridge.sqlite"),
      accountSession: path.join(stateDir, "wechat-account.json"),
      offsets: path.join(stateDir, "offsets.json")
    }
  };
}
