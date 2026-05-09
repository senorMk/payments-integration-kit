import { createHmac, timingSafeEqual } from "node:crypto";

export type VerifyOptions = {
  payload: string;
  signature: string;
  secret: string;
  timestamp?: number;
  toleranceSeconds?: number;
  algorithm?: "sha256" | "sha512";
};

export class WebhookVerificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WebhookVerificationError";
  }
}

export function verifyWebhook(opts: VerifyOptions): void {
  const algo = opts.algorithm ?? "sha256";
  const tolerance = opts.toleranceSeconds ?? 300;

  if (opts.timestamp !== undefined) {
    const ageSeconds = Math.abs(Date.now() / 1000 - opts.timestamp);
    if (ageSeconds > tolerance) {
      throw new WebhookVerificationError("Timestamp outside tolerance window");
    }
  }

  const signedPayload =
    opts.timestamp !== undefined
      ? `${opts.timestamp}.${opts.payload}`
      : opts.payload;
  const expected = createHmac(algo, opts.secret)
    .update(signedPayload)
    .digest("hex");

  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(opts.signature, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new WebhookVerificationError("Signature mismatch");
  }
}

export function signWebhook(
  payload: string,
  secret: string,
  timestamp?: number,
  algorithm: "sha256" | "sha512" = "sha256",
): string {
  const signedPayload =
    timestamp !== undefined ? `${timestamp}.${payload}` : payload;
  return createHmac(algorithm, secret).update(signedPayload).digest("hex");
}
