/**
 * Bounded in-memory sliding-window rate limiter with automatic TTL eviction.
 * Protects authentication, registration, and API endpoints against brute-force,
 * credential stuffing, and unbounded memory exhaustion (OOM DoS).
 */

interface AttemptBucket {
  count: number;
  resetAt: number;
}

const MAX_BUCKETS = 10_000;
const PRUNE_INTERVAL_MS = 60_000;

const globalForRateLimit = globalThis as unknown as {
  authRateLimits?: Map<string, AttemptBucket>;
  authRateLimitsLastPrune?: number;
};

const buckets =
  globalForRateLimit.authRateLimits ??
  (globalForRateLimit.authRateLimits = new Map<string, AttemptBucket>());

function pruneExpiredBuckets(now: number): void {
  const lastPrune = globalForRateLimit.authRateLimitsLastPrune ?? 0;
  if (buckets.size < MAX_BUCKETS && now - lastPrune < PRUNE_INTERVAL_MS) {
    return;
  }

  globalForRateLimit.authRateLimitsLastPrune = now;
  for (const [k, entry] of buckets.entries()) {
    if (now >= entry.resetAt) {
      buckets.delete(k);
    }
  }

  // Hard ceiling eviction (FIFO) if an attacker floods unique keys within one window
  if (buckets.size >= MAX_BUCKETS) {
    const excess = buckets.size - Math.floor(MAX_BUCKETS * 0.8);
    let removed = 0;
    for (const k of buckets.keys()) {
      buckets.delete(k);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export function checkRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number
): { allowed: boolean; retryAfterMinutes: number } {
  const now = Date.now();
  pruneExpiredBuckets(now);

  const entry = buckets.get(key);
  if (!entry || now >= entry.resetAt) {
    if (entry) buckets.delete(key);
    return { allowed: true, retryAfterMinutes: 0 };
  }

  if (entry.count >= maxAttempts) {
    const remainingMs = Math.max(0, entry.resetAt - now);
    return {
      allowed: false,
      retryAfterMinutes: Math.max(1, Math.ceil(remainingMs / 60_000)),
    };
  }

  return { allowed: true, retryAfterMinutes: 0 };
}

export function recordFailedAttempt(key: string, windowMs: number): void {
  const now = Date.now();
  pruneExpiredBuckets(now);

  const entry = buckets.get(key);
  if (!entry || now >= entry.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
  } else {
    entry.count += 1;
  }
}

/**
 * Atomic check-and-increment rate limiter for general API endpoints.
 */
export function consumeRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterMinutes: number } {
  const status = checkRateLimit(key, maxRequests, windowMs);
  if (!status.allowed) {
    return status;
  }
  recordFailedAttempt(key, windowMs);
  return { allowed: true, retryAfterMinutes: 0 };
}

export function clearRateLimit(key: string): void {
  buckets.delete(key);
}
