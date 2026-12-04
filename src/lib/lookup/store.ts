import type { LookupPayload } from "./comps";

/**
 * Where lookup state lives. Two implementations: MemoryStore (tests and
 * local runs) and SupabaseStore (production, project ab-ops). Every write
 * that guards money is a single atomic step.
 */
export interface LookupStore {
  /** A cached payload that has not expired, or null. */
  getCache(key: string, now: Date): Promise<LookupPayload | null>;
  putCache(keys: string[], payload: LookupPayload, expiresAt: Date): Promise<void>;
  /**
   * Counts one lookup for every visitor key, only if every key is still under
   * the limit for that day. Returns whether it was allowed.
   */
  hitVisitor(keys: string[], day: string, limit: number): Promise<{ allowed: boolean }>;
  /**
   * Adds `units` to the period's count only if the result stays at or under
   * `cap`. Returns the count after the attempt and whether it was allowed.
   */
  reserve(period: string, units: number, cap: number): Promise<{ allowed: boolean; used: number }>;
  /** The period's count, nothing else. */
  used(period: string): Promise<number>;
}

export class MemoryStore implements LookupStore {
  cache = new Map<string, { payload: LookupPayload; expiresAt: number }>();
  visitors = new Map<string, number>();
  usage = new Map<string, number>();

  async getCache(key: string, now: Date) {
    const hit = this.cache.get(key);
    if (!hit || hit.expiresAt <= now.getTime()) return null;
    return hit.payload;
  }
  async putCache(keys: string[], payload: LookupPayload, expiresAt: Date) {
    for (const k of keys) this.cache.set(k, { payload, expiresAt: expiresAt.getTime() });
  }
  async hitVisitor(keys: string[], day: string, limit: number) {
    const ids = keys.map((k) => `${day}|${k}`);
    if (ids.some((id) => (this.visitors.get(id) ?? 0) >= limit)) return { allowed: false };
    for (const id of ids) this.visitors.set(id, (this.visitors.get(id) ?? 0) + 1);
    return { allowed: true };
  }
  async reserve(period: string, units: number, cap: number) {
    const now = this.usage.get(period) ?? 0;
    if (now + units > cap) return { allowed: false, used: now };
    this.usage.set(period, now + units);
    return { allowed: true, used: now + units };
  }
  async used(period: string) {
    return this.usage.get(period) ?? 0;
  }
}
