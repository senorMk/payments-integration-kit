import { strict as assert } from "node:assert";
import { test } from "node:test";
import { Ledger, UnbalancedTransactionError } from "../src/ledger.js";

test("balanced transaction posts and updates balances", () => {
  const ledger = new Ledger();
  ledger.post({
    id: "tx1",
    currency: "ZMW",
    entries: [
      { account: "cash", direction: "debit", amount: 1000n },
      { account: "revenue", direction: "credit", amount: 1000n },
    ],
  });
  assert.equal(ledger.balance("cash", "ZMW"), 1000n);
  assert.equal(ledger.balance("revenue", "ZMW"), -1000n);
});

test("unbalanced transaction throws", () => {
  const ledger = new Ledger();
  assert.throws(
    () =>
      ledger.post({
        id: "tx2",
        currency: "ZMW",
        entries: [
          { account: "a", direction: "debit", amount: 100n },
          { account: "b", direction: "credit", amount: 99n },
        ],
      }),
    UnbalancedTransactionError,
  );
});
