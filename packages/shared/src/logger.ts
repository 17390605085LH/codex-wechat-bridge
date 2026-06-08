export type LogLevel = "debug" | "info" | "warn" | "error";

export interface Logger {
  log(level: LogLevel, message: string, context?: Record<string, unknown>): void;
  child(context: Record<string, unknown>): Logger;
}

export function createLogger(baseContext: Record<string, unknown> = {}): Logger {
  return {
    log(level, message, context = {}) {
      const payload = {
        ts: new Date().toISOString(),
        level,
        message,
        context: {
          ...baseContext,
          ...context
        }
      };
      process.stdout.write(`${JSON.stringify(payload)}\n`);
    },
    child(context) {
      return createLogger({
        ...baseContext,
        ...context
      });
    }
  };
}
