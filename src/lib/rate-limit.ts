/**
 * Lightweight rate limiter: Upstash when configured, otherwise in-memory sliding window.
 * In-memory is per-server instance — use Upstash in production for distributed APIs.
 */

type Bucket = { count: number; resetAt: number };

const memory = new Map<string, Bucket>();

const WINDOW_MS = 60_000;
const DEFAULT_MAX = 60;

function memoryLimit(key: string, max: number): { ok: boolean; remaining: number } {
  const now = Date.now();
  let b = memory.get(key);
  if (!b || now > b.resetAt) {
    b = { count: 0, resetAt: now + WINDOW_MS };
    memory.set(key, b);
  }
  if (b.count >= max) {
    return { ok: false, remaining: 0 };
  }
  b.count += 1;
  return { ok: true, remaining: max - b.count };
}

export async function rateLimit(
  key: string,
  max: number = DEFAULT_MAX,
): Promise<{ ok: boolean; remaining: number }> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    return memoryLimit(key, max);
  }
  try {
    const redisKey = `rl:${key}`;
    const res = await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify([
        ["INCR", redisKey],
        ["EXPIRE", redisKey, Math.ceil(WINDOW_MS / 1000).toString()],
      ]),
    });
    if (!res.ok) return memoryLimit(key, max);
    const data = (await res.json()) as { result?: unknown[] };
    const count = Number((data.result?.[0] as { result?: string })?.result ?? 0);
    return { ok: count <= max, remaining: Math.max(0, max - count) };
  } catch {
    return memoryLimit(key, max);
  }
}
