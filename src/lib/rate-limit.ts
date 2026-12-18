type Bucket = { count: number; resetAt: number };

declare global {
  // eslint-disable-next-line no-var
  var __archaiRateLimit: Map<string, Bucket> | undefined;
}

export function rateLimit(key: string, limit = 6, windowMs = 10 * 60 * 1000): boolean {
  const store = (globalThis.__archaiRateLimit ??= new Map<string, Bucket>());
  const now = Date.now();
  const bucket = store.get(key);
  if (!bucket || bucket.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}
