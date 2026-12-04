import type { LookupPayload } from "./comps";
import type { LookupStore } from "./store";

/** Server-only PostgREST RPCs, authorized by a publishable key and lookup token.
 * See supabase/migrations/20261201010000_home_value_lookup_token_gate.sql.
 */
export class SupabaseStore implements LookupStore {
  private url: string;
  private publishableKey: string;
  private token: string;
  private fetchImpl: typeof fetch;

  constructor(url: string, publishableKey: string, token: string, fetchImpl: typeof fetch = fetch) {
    this.url = url;
    this.publishableKey = publishableKey;
    this.token = token;
    this.fetchImpl = fetchImpl;
  }

  private async call(path: string, init: RequestInit = {}) {
    const res = await this.fetchImpl(`${this.url.replace(/\/$/, "")}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: this.publishableKey,
        Authorization: `Bearer ${this.publishableKey}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`supabase ${path} ${res.status}`);
    const text = await res.text();
    if (text.includes("lookup token rejected")) throw new Error("lookup store unavailable");
    return text ? JSON.parse(text) : null;
  }

  private rpc(fn: string, args: Record<string, unknown>) {
    return this.call(`rpc/${fn}`, { method: "POST", body: JSON.stringify(args) });
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async getCache(key: string, _now: Date) {
    // Expiration is checked against the database clock by the function.
    return (await this.rpc("home_lookup_cache_get_t", {
      p_token: this.token,
      p_address_key: key,
    })) as LookupPayload | null;
  }

  async putCache(keys: string[], payload: LookupPayload, expiresAt: Date) {
    for (const key of keys) {
      await this.rpc("home_lookup_cache_put_t", {
        p_token: this.token,
        p_address_key: key,
        p_payload: payload,
        p_fetched_at: payload.fetchedAt,
        p_expires_at: expiresAt.toISOString(),
      });
    }
  }

  async hitVisitor(keys: string[], day: string, limit: number) {
    const allowed = (await this.rpc("home_lookup_visitor_hit_t", {
      p_token: this.token,
      p_keys: keys,
      p_day: day,
      p_limit: limit,
    })) as boolean;
    return { allowed: allowed === true };
  }

  async reserve(period: string, units: number, cap: number) {
    const rows = (await this.rpc("home_lookup_reserve_t", {
      p_token: this.token,
      p_period: period,
      p_units: units,
      p_cap: cap,
    })) as { allowed: boolean; used: number }[];
    const r = rows?.[0];
    return { allowed: r?.allowed === true, used: r?.used ?? cap };
  }

  async used(period: string) {
    // The public function takes no arguments and reports the latest period.
    const rows = (await this.rpc("home_lookup_usage_public", {})) as {
      period: string;
      used: number;
    }[];
    const r = rows?.[0];
    return r && r.period === period ? r.used : 0;
  }
}
