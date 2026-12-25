/** In memory, per server instance: enough to stop a public demo being hammered. */
const hits = new Map<string, number[]>()

export function overLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now()
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  list.push(now)
  hits.set(key, list)
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k)
  return list.length > max
}

export function resetLimits() {
  hits.clear()
}

export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local"

export const HOUR = 3_600_000
export const DAY = 24 * HOUR
export const LIMITS = { script: [120, HOUR], check: [600, HOUR], claude: [20, DAY] } as const

/** Seconds until the oldest counted request leaves the window, so a client knows when it may try again. */
function retryAfterSeconds(key: string, max: number, windowMs: number): number {
  const list = hits.get(key) ?? []
  // The next request is allowed once fewer than `max` remain in the window: wait for entry n - max to expire.
  const oldest = list[Math.max(0, list.length - max)] ?? Date.now()
  return Math.max(1, Math.ceil((oldest + windowMs - Date.now()) / 1000))
}

export function limited(req: Request, name: keyof typeof LIMITS, cost = 1): Response | null {
  const [max, win] = LIMITS[name]
  const key = `${name}:${clientIp(req)}`
  for (let i = 0; i < cost - 1; i++) overLimit(key, max, win)
  if (!overLimit(key, max, win)) return null
  return json({ error: "Too many requests from this address. Try again later." }, 429, { "retry-after": String(retryAfterSeconds(key, max, win)) })
}

export async function readBody(req: Request, maxBytes = 256_000): Promise<string | Response> {
  const text = await req.text()
  if (text.length > maxBytes) return json({ error: `Request too large (limit ${Math.round(maxBytes / 1000)} KB).` }, 413)
  return text
}

export function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(data, { status, headers: { "cache-control": "no-store", ...headers } })
}
