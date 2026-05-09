export type IdempotencyRecord<T> = {
  key: string;
  fingerprint: string;
  result: T;
  createdAt: number;
};

export interface IdempotencyStore<T> {
  get(key: string): Promise<IdempotencyRecord<T> | undefined>;
  put(record: IdempotencyRecord<T>): Promise<void>;
}

export class InMemoryIdempotencyStore<T> implements IdempotencyStore<T> {
  private readonly map = new Map<string, IdempotencyRecord<T>>();

  async get(key: string) {
    return this.map.get(key);
  }

  async put(record: IdempotencyRecord<T>) {
    this.map.set(record.key, record);
  }
}

export class IdempotencyConflictError extends Error {
  constructor(public readonly key: string) {
    super(`Idempotency key "${key}" was reused with a different request body`);
    this.name = "IdempotencyConflictError";
  }
}

export async function withIdempotency<T>(
  store: IdempotencyStore<T>,
  key: string,
  fingerprint: string,
  handler: () => Promise<T>,
): Promise<T> {
  const existing = await store.get(key);
  if (existing) {
    if (existing.fingerprint !== fingerprint) {
      throw new IdempotencyConflictError(key);
    }
    return existing.result;
  }
  const result = await handler();
  await store.put({ key, fingerprint, result, createdAt: Date.now() });
  return result;
}
