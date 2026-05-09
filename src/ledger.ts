export type Money = { amount: bigint; currency: string };

export type LedgerEntry = {
  account: string;
  direction: "debit" | "credit";
  amount: bigint;
};

export type Transaction = {
  id: string;
  currency: string;
  entries: LedgerEntry[];
  postedAt: number;
  memo?: string;
};

export class UnbalancedTransactionError extends Error {
  constructor(public readonly id: string) {
    super(`Transaction ${id} does not balance: debits != credits`);
    this.name = "UnbalancedTransactionError";
  }
}

export class Ledger {
  private readonly transactions: Transaction[] = [];

  post(tx: Omit<Transaction, "postedAt">): Transaction {
    const debits = sum(tx.entries.filter((e) => e.direction === "debit"));
    const credits = sum(tx.entries.filter((e) => e.direction === "credit"));
    if (debits !== credits) throw new UnbalancedTransactionError(tx.id);
    const posted: Transaction = { ...tx, postedAt: Date.now() };
    this.transactions.push(posted);
    return posted;
  }

  balance(account: string, currency: string): bigint {
    let bal = 0n;
    for (const tx of this.transactions) {
      if (tx.currency !== currency) continue;
      for (const e of tx.entries) {
        if (e.account !== account) continue;
        bal += e.direction === "debit" ? e.amount : -e.amount;
      }
    }
    return bal;
  }

  history(): readonly Transaction[] {
    return this.transactions;
  }
}

function sum(entries: LedgerEntry[]): bigint {
  return entries.reduce((acc, e) => acc + e.amount, 0n);
}
