import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  IdempotencyConflictError,
  InMemoryIdempotencyStore,
  withIdempotency,
} from "../src/idempotency.js";

test("returns cached result on replay with same fingerprint", async () => {
  const store = new InMemoryIdempotencyStore<number>();
  let calls = 0;
  const handler = async () => ++calls;

  const a = await withIdempotency(store, "k", "fp", handler);
  const b = await withIdempotency(store, "k", "fp", handler);

  assert.equal(a, 1);
  assert.equal(b, 1);
  assert.equal(calls, 1);
});

test("throws on key reuse with different fingerprint", async () => {
  const store = new InMemoryIdempotencyStore<number>();
  await withIdempotency(store, "k", "fp1", async () => 1);
  await assert.rejects(
    () => withIdempotency(store, "k", "fp2", async () => 2),
    IdempotencyConflictError,
  );
});
