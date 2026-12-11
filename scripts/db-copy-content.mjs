#!/usr/bin/env node
/**
 * Copies the site's content from the LOCAL database to PRODUCTION.
 *
 *   npm run db:copy-content            # preview: what would be copied
 *   npm run db:copy-content -- --yes   # copy
 *
 * Content lives only in MongoDB (nothing is built into the code), so this is
 * how a fresh production database gets the services, projects, Journal
 * articles and saved page sections you've entered locally. It only fills
 * EMPTY collections — anything already in production is left untouched — and
 * never copies admin accounts, sessions or enquiries.
 *
 * Local settings come from .env.development, production from .env.production.
 * `--to=<mongodb uri>` targets another database instead (e.g. a test copy).
 * Prints host and database names only — never a connection string.
 */

import nextEnv from "@next/env";
import { MongoClient, ServerApiVersion } from "mongodb";
import { resolveMongoConfig } from "../src/lib/server/mongo-config.mjs";

const CONTENT = ["services", "projects", "posts", "site_sections"];
const LABELS = { services: "services", projects: "projects", posts: "Journal articles", site_sections: "page sections" };

const write = process.argv.includes("--yes");
const toArg = process.argv.find((arg) => arg.startsWith("--to="))?.slice(5);
const silent = { info: () => {}, error: console.error };

const localEnv = { ...nextEnv.loadEnvConfig(process.cwd(), true, silent).combinedEnv };
const productionEnv = { ...nextEnv.loadEnvConfig(process.cwd(), false, silent, true).combinedEnv };
const source = resolveMongoConfig({ ...localEnv, NODE_ENV: "development" });
const target = toArg ? resolveMongoConfig({ MONGODB_URI: toArg }) : resolveMongoConfig({ ...productionEnv, NODE_ENV: "production" });

if (!source) {
  console.error("MONGODB_URI is not set in .env.development.");
  process.exit(1);
}
if (!target) {
  console.error("MONGODB_URI is not set in .env.production (or pass --to=<uri>).");
  process.exit(1);
}
if (source.host === target.host && source.dbName === target.dbName) {
  console.error("Source and target are the same database — nothing to do.");
  process.exit(1);
}

const connect = (config) =>
  new MongoClient(config.uri, {
    appName: config.appName,
    ...(config.isAtlas ? { serverApi: { version: ServerApiVersion.v1, strict: true, deprecationErrors: true } } : {}),
    serverSelectionTimeoutMS: config.isAtlas ? 10000 : 3000,
  });

const from = connect(source);
const to = connect(target);

try {
  await Promise.all([from.connect(), to.connect()]);
  const sourceDb = from.db(source.dbName);
  const targetDb = to.db(target.dbName);

  console.log(`From: ${source.host} / ${source.dbName}`);
  console.log(`To:   ${target.host} / ${target.dbName}${write ? "" : "   (preview — add --yes to copy)"}\n`);

  let copied = 0;
  for (const name of CONTENT) {
    const docs = await sourceDb.collection(name).find().toArray();
    const existing = await targetDb.collection(name).countDocuments({}, { limit: 1 });
    const label = LABELS[name].padEnd(17);

    if (docs.length === 0) {
      console.log(`  ${label} nothing locally`);
    } else if (existing > 0) {
      console.log(`  ${label} skipped — production already has some (left untouched)`);
    } else if (!write) {
      console.log(`  ${label} ${docs.length} would be copied`);
    } else {
      const { insertedCount } = await targetDb.collection(name).insertMany(docs, { ordered: true });
      copied += insertedCount;
      console.log(`  ${label} ${insertedCount} copied`);
    }
  }

  if (write) {
    console.log(`\n✔ Done — ${copied} documents copied. The live site picks them up within a few minutes (or on the next deploy).`);
  }
} catch (error) {
  console.error(`✖ Copy failed: ${error instanceof Error ? error.message : error}`);
  if (/whitelist|IP|ECONNREFUSED|Server selection timed out/i.test(String(error))) {
    console.error("  Check that both databases are reachable (Atlas → Network Access must allow this machine's IP).");
  }
  process.exitCode = 1;
} finally {
  await Promise.all([from.close(), to.close()]);
}
