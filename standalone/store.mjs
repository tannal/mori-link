import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
export function database(path) {
  const db = new DatabaseSync(path);
  db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;");
  db.exec(
    readFileSync(new URL("../drizzle/0000_mori.sql", import.meta.url), "utf8"),
  );
  return {
    prepare(sql) {
      const statement = db.prepare(sql);
      return {
        bind(...params) {
          return {
            async first() {
              return statement.get(...params);
            },
            async all() {
              return { results: statement.all(...params) };
            },
            async run() {
              return { meta: statement.run(...params) };
            },
          };
        },
      };
    },
  };
}
