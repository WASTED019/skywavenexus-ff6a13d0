import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync(
  new URL("../../drizzle/migrations/0013_public_chat_hourly_limit.sql", import.meta.url),
  "utf8",
);
const accessMigration = readFileSync(
  new URL("../../drizzle/migrations/0014_restrict_chat_counter_access.sql", import.meta.url),
  "utf8",
);

assert.match(migration, /IF v_message_count <= 20 THEN/);
assert.match(migration, /remaining := 20 - v_message_count/);
assert.match(migration, /interval '1 hour'/);
assert.match(accessMigration, /REVOKE ALL ON TABLE public\.public_chat_rate_limits FROM PUBLIC, anon, authenticated/);