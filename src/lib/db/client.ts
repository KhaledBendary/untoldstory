import "server-only";
import postgres from "postgres";
import { IS_TEST_SITE, isWriteSql } from "@/lib/test-site";

/**
 * The one Postgres connection the running app uses.
 *
 * Pooled URL (pgbouncer) because serverless invocations are many and short —
 * the non-pooled URL is only for the one-off migration scripts. Cached on
 * globalThis so hot-reload in dev and reused lambdas in prod don't open a new
 * pool every time.
 *
 * server-only: this module must never be bundled into client code — it holds
 * the database credentials.
 */

const KEY = Symbol.for("gus.postgres");

function create() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return postgres(url, {
    ssl: "require",
    max: 10,
    idle_timeout: 20,
    connect_timeout: 15,
    // Supabase's transaction pooler (and pgbouncer in general) doesn't support
    // prepared statements — disable them so the pooled connection works.
    prepare: false,
    onnotice: () => {},
  });
}

type Sql = ReturnType<typeof create>;
const store = globalThis as unknown as { [KEY]?: Sql };

/**
 * A query that fails only when something waits for it. A plain rejected promise
 * would count as unhandled when a query is built as a fragment and never run.
 */
function refused(reason: string) {
  const fail = () => Promise.reject(new Error(reason));
  return {
    then: (ok?: ((v: unknown) => unknown) | null, bad?: ((e: unknown) => unknown) | null) => fail().then(ok, bad),
    catch: (bad?: ((e: unknown) => unknown) | null) => fail().catch(bad),
    finally: (done?: (() => void) | null) => fail().finally(done),
  };
}

/**
 * The test version's connection: reads pass through, writes are refused before
 * they reach the database. Without a DATABASE_URL every query is refused and
 * the pages use their built-in content, so the test version builds either way.
 */
function readOnly(): Sql {
  const real = process.env.DATABASE_URL || process.env.POSTGRES_URL ? (store[KEY] ??= create()) : null;
  const LOCKED = "Test version: the database is read-only here";
  const ABSENT = "Test version: no database connected";

  return new Proxy((real ?? function noDatabase() {}) as unknown as Sql, {
    apply(_target, _self, args: unknown[]) {
      const first = args[0] as (string[] & { raw?: unknown }) | undefined;
      if (Array.isArray(first) && first.raw && isWriteSql(first.join(" ? "))) return refused(LOCKED);
      if (!real) return refused(ABSENT);
      return Reflect.apply(real as unknown as (...a: unknown[]) => unknown, undefined, args);
    },
    get(_target, prop) {
      if (prop === "begin" || prop === "reserve" || prop === "file") return () => refused(LOCKED);
      if (prop === "unsafe") {
        return (text: string, ...rest: unknown[]) => {
          if (isWriteSql(String(text))) return refused(LOCKED);
          if (!real) return refused(ABSENT);
          return (real.unsafe as (...a: unknown[]) => unknown)(text, ...rest);
        };
      }
      if (!real) return () => refused(ABSENT);
      return Reflect.get(real as unknown as object, prop);
    },
  });
}

export const sql: Sql = IS_TEST_SITE ? readOnly() : store[KEY] ?? (store[KEY] = create());
