import { one, q } from './db';

/**
 * Durable throttle. Serverless instances do not share memory, so the counter
 * lives in the database: one row per key with a window and an optional lock.
 */
export async function hit(
  key: string,
  limit: number,
  windowSeconds: number,
  lockSeconds = 0
): Promise<{ allowed: boolean; lockedFor?: number }> {
  const row = await one<{ count: number; window_start: string; locked_until: string | null }>(
    'select count, window_start, locked_until from rate_limits where key = $1',
    [key]
  );

  if (row?.locked_until && new Date(row.locked_until).getTime() > Date.now()) {
    return { allowed: false, lockedFor: Math.ceil((new Date(row.locked_until).getTime() - Date.now()) / 1000) };
  }

  const fresh = !row || Date.now() - new Date(row.window_start).getTime() > windowSeconds * 1000;
  if (fresh) {
    await q(
      `insert into rate_limits (key, count, window_start, locked_until) values ($1, 1, now(), null)
       on conflict (key) do update set count = 1, window_start = now(), locked_until = null`,
      [key]
    );
    return { allowed: true };
  }

  const next = row.count + 1;
  const lockedUntil = lockSeconds > 0 && next >= limit ? new Date(Date.now() + lockSeconds * 1000) : null;
  await q('update rate_limits set count = $2, locked_until = coalesce($3, locked_until) where key = $1', [
    key,
    next,
    lockedUntil ? lockedUntil.toISOString() : null,
  ]);
  return { allowed: next <= limit, lockedFor: lockedUntil ? lockSeconds : undefined };
}

/** Clears a key, used after a successful sign-in. */
export async function clear(key: string): Promise<void> {
  await q('delete from rate_limits where key = $1', [key]);
}
