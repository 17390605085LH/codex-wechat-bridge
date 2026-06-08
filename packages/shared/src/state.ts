import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface JsonStateStore {
  read<T>(filename: string, fallback: T): Promise<T>;
  write<T>(filename: string, value: T): Promise<void>;
}

export function createJsonStateStore(baseDir: string): JsonStateStore {
  async function ensureBaseDir() {
    await mkdir(baseDir, { recursive: true });
  }

  return {
    async read<T>(filename: string, fallback: T): Promise<T> {
      try {
        const content = await readFile(path.join(baseDir, filename), "utf8");
        return JSON.parse(content) as T;
      } catch (error) {
        const maybeError = error as NodeJS.ErrnoException;
        if (maybeError.code === "ENOENT") {
          return fallback;
        }
        throw error;
      }
    },
    async write<T>(filename: string, value: T): Promise<void> {
      await ensureBaseDir();
      await writeFile(
        path.join(baseDir, filename),
        `${JSON.stringify(value, null, 2)}\n`,
        "utf8"
      );
    }
  };
}
