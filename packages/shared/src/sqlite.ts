export interface SqliteHandle {
  filename: string;
}

export function createSqliteHandle(filename: string): SqliteHandle {
  return { filename };
}
