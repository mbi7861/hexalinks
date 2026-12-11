#!/usr/bin/env node
/**
 * Checks the MongoDB connection from the command line.
 *
 *   npm run db:ping              # LOCAL      (.env.development — MongoDB on this machine)
 *   npm run db:ping:production   # PRODUCTION (.env.production — Atlas)
 *
 * Prints the host and database name only — never the connection string.
 */

import nextEnv from "@next/env";
import { MongoClient, ServerApiVersion } from "mongodb";
import { resolveMongoConfig } from "../src/lib/server/mongo-config.mjs";

const production = process.argv.includes("--production");
const environment = production ? "production" : "development";
const label = production ? "production" : "local";

// Load the same .env files Next.js would for this environment.
nextEnv.loadEnvConfig(process.cwd(), !production, { info: () => {}, error: console.error });
const config = resolveMongoConfig({ ...process.env, NODE_ENV: environment });

if (!config) {
  console.error(`MONGODB_URI is not set for ${label}. Add it to .env.${environment}.`);
  process.exit(1);
}

const client = new MongoClient(config.uri, {
  appName: config.appName,
  ...(config.isAtlas ? { serverApi: { version: ServerApiVersion.v1, strict: true, deprecationErrors: true } } : {}),
  serverSelectionTimeoutMS: config.isAtlas ? 10000 : 3000,
});

try {
  const started = Date.now();
  await client.connect();
  await client.db("admin").command({ ping: 1 });
  const collections = await client.db(config.dbName).listCollections({}, { nameOnly: true }).toArray();
  console.log(`✔ Connected to MongoDB (${label})`);
  console.log(`  host:        ${config.host}`);
  console.log(`  database:    ${config.dbName}`);
  console.log(`  collections: ${collections.length ? collections.map((c) => c.name).join(", ") : "none yet"}`);
  console.log(`  round trip:  ${Date.now() - started} ms`);
} catch (error) {
  console.error(`✖ Could not connect to MongoDB (${label}): ${error instanceof Error ? error.message : error}`);
  if (!config.isAtlas && /ECONNREFUSED|Server selection timed out/i.test(String(error))) {
    console.error("  Local MongoDB isn't running. Start it with: brew services start mongodb-community");
  } else if (/whitelist|IP|ECONNREFUSED|Server selection timed out/i.test(String(error))) {
    console.error("  Check Atlas → Network Access: this machine's IP must be allowed.");
  }
  if (/auth|Authentication failed/i.test(String(error))) {
    console.error("  Check the database user's username/password (Atlas → Database Access).");
  }
  process.exitCode = 1;
} finally {
  await client.close();
}
