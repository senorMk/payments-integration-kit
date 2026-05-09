import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  WebhookVerificationError,
  signWebhook,
  verifyWebhook,
} from "../src/webhook.js";

test("valid signature verifies", () => {
  const payload = '{"event":"x"}';
  const secret = "s";
  const ts = Math.floor(Date.now() / 1000);
  const sig = signWebhook(payload, secret, ts);
  assert.doesNotThrow(() =>
    verifyWebhook({ payload, signature: sig, secret, timestamp: ts }),
  );
});

test("tampered payload fails verification", () => {
  const secret = "s";
  const ts = Math.floor(Date.now() / 1000);
  const sig = signWebhook("a", secret, ts);
  assert.throws(
    () => verifyWebhook({ payload: "b", signature: sig, secret, timestamp: ts }),
    WebhookVerificationError,
  );
});

test("stale timestamp rejected", () => {
  const payload = "p";
  const secret = "s";
  const ts = Math.floor(Date.now() / 1000) - 10_000;
  const sig = signWebhook(payload, secret, ts);
  assert.throws(
    () =>
      verifyWebhook({
        payload,
        signature: sig,
        secret,
        timestamp: ts,
        toleranceSeconds: 300,
      }),
    WebhookVerificationError,
  );
});
