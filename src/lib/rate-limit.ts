/** Best-effort, per server instance. Production needs a shared store or platform firewall rule. */
const hits = new Map<string, number[]>();
export function limited(key: string, max = 30, windowMs = 60_000, now = Date.now()): boolean { const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs); recent.push(now); hits.set(key, recent); if (hits.size > 5000) hits.delete(hits.keys().next().value!); return recent.length > max; }
