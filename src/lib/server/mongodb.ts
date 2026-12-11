import "server-only";
import { MongoClient, ServerApiVersion, type Db } from "mongodb";
import { resolveMongoConfig } from "./mongo-config.mjs";

/**
 * Shared MongoDB client for route handlers and server components.
 *
 * One connection pool per server process: the connect promise is cached on
 * `globalThis`, so Next's hot reloads in development don't open a new pool on
 * every edit, and production reuses the same pool for every request.
 *
 * LOCAL:      `.env.development` — MongoDB on this machine (`npm run dev`).
 * PRODUCTION: `.env.production` or the host's env settings — Atlas.
 */

declare global {
  // eslint-disable-next-line no-var
  var __hexalinksMongo: Promise<MongoClient> | undefined;
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("MONGODB_URI is not set.");
    this.name = "DatabaseNotConfiguredError";
  }
}

export function isDatabaseConfigured(): boolean {
  return resolveMongoConfig() !== null;
}

export function getMongoClient(): Promise<MongoClient> {
  const config = resolveMongoConfig();
  if (!config) return Promise.reject(new DatabaseNotConfiguredError());

  if (!globalThis.__hexalinksMongo) {
    const client = new MongoClient(config.uri, {
      appName: config.appName,
      // Stable API v1 as Atlas recommends; left off locally so any mongod version works.
      ...(config.isAtlas
        ? { serverApi: { version: ServerApiVersion.v1, strict: true, deprecationErrors: true } }
        : {}),
      maxPoolSize: 10,
      serverSelectionTimeoutMS: config.isAtlas ? 8000 : 3000,
    });

    globalThis.__hexalinksMongo = client.connect().catch((error: unknown) => {
      // Don't cache a failed connection — the next request retries.
      globalThis.__hexalinksMongo = undefined;
      throw error;
    });
  }

  return globalThis.__hexalinksMongo;
}

/** The app database — from MONGODB_DB, else the URI path, else "hexalinks". */
export async function getDb(): Promise<Db> {
  const config = resolveMongoConfig();
  if (!config) throw new DatabaseNotConfiguredError();
  const client = await getMongoClient();
  return client.db(config.dbName);
}

/** Round-trip check used by /api/health. */
export async function pingDatabase(): Promise<{ latencyMs: number }> {
  const started = Date.now();
  const client = await getMongoClient();
  await client.db("admin").command({ ping: 1 });
  return { latencyMs: Date.now() - started };
}
