import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("Enable Banking client is server-only and keeps credentials server-side", async () => {
  const source = await readFile(new URL("./enable-banking.ts", import.meta.url), "utf8");
  assert.match(source, /^import "server-only";/);
  assert.match(source, /ENABLE_BANKING_PRIVATE_KEY/);
  assert.doesNotMatch(source, /NEXT_PUBLIC_ENABLE_BANKING/);
});

test("Enable Banking client signs short-lived RS256 JWTs for the official API", async () => {
  const source = await readFile(new URL("./enable-banking.ts", import.meta.url), "utf8");
  assert.match(source, /"RS256"/);
  assert.match(source, /api\.enablebanking\.com/);
  assert.match(source, /setExpirationTime/);
});
