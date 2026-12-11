

const DEFAULT_DB = "hexalinks";
const CREDENTIALS_IN_URI = /^mongodb(\+srv)?:\/\/[^/?#]*@/;

/**
 * @typedef {{ uri: string; dbName: string; appName: string | undefined; host: string; isAtlas: boolean }} MongoConfig
 */

/**
 * @param {Record<string, string | undefined>} [env]
 * @returns {MongoConfig | null} null when no connection string is set.
 */
export function resolveMongoConfig(env = process.env) {
  const raw = (env.MONGODB_URI || env.MONGO_URI)?.trim();
  if (!raw) return null;

  const username = env.MONGODB_USERNAME?.trim();
  const password = env.MONGODB_PASSWORD;
  let uri = raw;

  // Function replacements, so a "$" in a password is never treated as a pattern.
  if (username) uri = uri.replace("<db_username>", () => encodeURIComponent(username));
  if (password) uri = uri.replace("<db_password>", () => encodeURIComponent(password));
  if (username && password && !CREDENTIALS_IN_URI.test(uri)) {
    uri = uri.replace(
      /^(mongodb(?:\+srv)?:\/\/)/,
      (scheme) => `${scheme}${encodeURIComponent(username)}:${encodeURIComponent(password)}@`
    );
  }

  return {
    uri,
    dbName: env.MONGODB_DB?.trim() || databaseFromUri(uri) || DEFAULT_DB,
    appName: env.MONGODB_URI_APP_NAME?.trim() || undefined,
    host: hostOf(uri),
    isAtlas: uri.startsWith("mongodb+srv://") || /\.mongodb\.net/.test(hostOf(uri)),
  };
}

/** "mongodb://localhost:27017/hexalinks?x=y" → "hexalinks" */
function databaseFromUri(uri) {
  const match = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

/** Host part only — safe to log, never includes credentials. */
function hostOf(uri) {
  const match = uri.match(/^mongodb(?:\+srv)?:\/\/(?:[^@/]*@)?([^/?#]+)/);
  return match ? match[1] : "unknown";
}
