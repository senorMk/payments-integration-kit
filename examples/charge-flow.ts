import { createHash } from "node:crypto";
import {
  InMemoryIdempotencyStore,
  Ledger,
  signWebhook,
  verifyWebhook,
  withIdempotency,
} from "../src/index.js";

type ChargeRequest = {
  customerId: string;
  amountMinor: bigint;
  currency: string;
};

type ChargeResult = { chargeId: string; status: "settled" };

const store = new InMemoryIdempotencyStore<ChargeResult>();
const ledger = new Ledger();

async function charge(
  idempotencyKey: string,
  req: ChargeRequest,
): Promise<ChargeResult> {
  const fingerprint = createHash("sha256")
    .update(JSON.stringify(req))
    .digest("hex");

  return withIdempotency(store, idempotencyKey, fingerprint, async () => {
    const chargeId = `ch_${Date.now()}`;
    ledger.post({
      id: chargeId,
      currency: req.currency,
      memo: `Charge for ${req.customerId}`,
      entries: [
        { account: `customer:${req.customerId}`, direction: "debit", amount: req.amountMinor },
        { account: "revenue", direction: "credit", amount: req.amountMinor },
      ],
    });
    return { chargeId, status: "settled" };
  });
}

async function main() {
  const req: ChargeRequest = {
    customerId: "cus_123",
    amountMinor: 5000n,
    currency: "ZMW",
  };

  const first = await charge("idem_abc", req);
  const replay = await charge("idem_abc", req);
  console.log("First call:", first);
  console.log("Replay:    ", replay, "(same chargeId — safe retry)");
  console.log("Customer balance:", ledger.balance("customer:cus_123", "ZMW"));

  const secret = "whsec_demo";
  const payload = JSON.stringify({ event: "charge.settled", chargeId: first.chargeId });
  const ts = Math.floor(Date.now() / 1000);
  const sig = signWebhook(payload, secret, ts);
  verifyWebhook({ payload, signature: sig, secret, timestamp: ts });
  console.log("Webhook verified.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
