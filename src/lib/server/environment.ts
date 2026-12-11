import "server-only";
import { resolveMongoConfig } from "@/lib/server/mongo-config.mjs";
import { isDatabaseConfigured, pingDatabase } from "@/lib/server/mongodb";

export interface EnvironmentInfo {
  mode: "Local" | "Production";
  database: string;
  databaseName: string;
  connected: boolean;
  latencyMs: number | null;
}

/** Which environment and database the admin panel is talking to, with a live ping. */
export async function describeEnvironment(): Promise<EnvironmentInfo> {
  const config = resolveMongoConfig();
  let latencyMs: number | null = null;
  if (isDatabaseConfigured()) {
    try {
      latencyMs = (await pingDatabase()).latencyMs;
    } catch {
      latencyMs = null;
    }
  }
  return {
    mode: process.env.NODE_ENV === "production" ? "Production" : "Local",
    database: !config ? "No database" : config.isAtlas ? "MongoDB Atlas" : "Local MongoDB",
    databaseName: config?.dbName ?? "—",
    connected: latencyMs !== null,
    latencyMs,
  };
}
