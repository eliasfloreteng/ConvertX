import { randomBytes } from "node:crypto";
import db from "../../db/db";
import { ApiKey, User } from "../../db/types";

export function generateApiKey(): string {
  const bytes = randomBytes(32);
  const key = bytes.toString("base64url");
  return `cx_${key}`;
}

export function hashApiKey(key: string): string {
  const hasher = new Bun.CryptoHasher("sha256");
  hasher.update(key);
  return hasher.digest("hex");
}

export async function validateApiKey(key: string): Promise<User | null> {
  if (!key || !key.startsWith("cx_")) {
    return null;
  }

  const keyHash = hashApiKey(key);

  const apiKey = db
    .query("SELECT * FROM api_keys WHERE key_hash = ? AND is_active = 1")
    .as(ApiKey)
    .get(keyHash);

  if (!apiKey) {
    return null;
  }

  // Update last_used_at
  db.query("UPDATE api_keys SET last_used_at = ? WHERE id = ?").run(
    new Date().toISOString(),
    apiKey.id,
  );

  // Get and return the user
  const user = db.query("SELECT * FROM users WHERE id = ?").as(User).get(apiKey.user_id);

  return user || null;
}

export function createApiKey(userId: number, name: string): string {
  const fullKey = generateApiKey();
  const keyHash = hashApiKey(fullKey);
  const keyPrefix = fullKey.substring(0, 10);

  db.query(
    "INSERT INTO api_keys (user_id, name, key_hash, key_prefix, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(userId, name, keyHash, keyPrefix, new Date().toISOString());

  return fullKey;
}

export function revokeApiKey(userId: number, keyId: number): boolean {
  const result = db
    .query("UPDATE api_keys SET is_active = 0 WHERE id = ? AND user_id = ?")
    .run(keyId, userId);

  return result.changes > 0;
}

export function listApiKeys(userId: number): ApiKey[] {
  return db
    .query("SELECT * FROM api_keys WHERE user_id = ? AND is_active = 1 ORDER BY created_at DESC")
    .as(ApiKey)
    .all(userId);
}
