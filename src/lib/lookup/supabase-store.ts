import type { LookupPayload } from "./comps";
import type { LookupStore } from "./store";

/**
 * Supabase (project ab-ops) through its REST API with the service role key,
 * server side only. Tables and functions: supabase/migrations/
 * 20261201000000_home_value_lookup.sql. Row level security is on with no
 * policies, so only this key (or the public count function) can reach them.
 */
export class SupabaseStore implements LookupStore {
  private url: string;
  private serviceKey: string;
  private fetchImpl: typeof fetch;

  constructor(url: string, serviceKey: string, fetchImpl: typeof fetch = fetch) {
    this.url = url;
    this.serviceKey = serviceKey;
    this.fetchImpl = fetchImpl;
  }

  private async call(path: string, init: RequestInit & { prefer?: string } = {}) {
    const res = await this.fetchImpl(`${this.url.replace(/\/$/, "")}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: this.serviceKey,
        Authorization: `Bearer ${this.serviceKey}`,
        "Content-Type": "application/json",
        ...(init.prefer ? { Prefer: init.prefer } : {}),
      },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`supabase ${path} ${res.status}`);
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  private rpc(fn: string, args: Record<string, unknown>) {
    return this.call(`rpc/${fn}`, { method: "POST", body: JSON.stringify(args) });
  }

  async getCache(key: string, now: Date) {
    const rows = (await this.call(
      `home_lookup_cache?address_key=eq.${encodeURIComponent(key)}&expires_at=gt.${encodeURIComponent(now.toISOString())}&select=payload`,
    )) as { payload: LookupPayload }[];
    return rows?.[0]?.payload ?? null;
  }

  async putCache(keys: string[], payload: LookupPayload, expiresAt: Date) {
    await this.call("home_lookup_cache?on_conflict=address_key", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: JSON.stringify(
        keys.map((k) => ({
          address_key: k,
          payload,
          fetched_at: payload.fetchedAt,
          expires_at: expiresAt.toISOString(),
        })),
      ),
    });
  }

  async hitVisitor(keys: string[], day: string, limit: number) {
    const allowed = (await this.rpc("home_lookup_visitor_hit", {
      p_keys: keys,
      p_day: day,
      p_limit: limit,
    })) as boolean;
    return { allowed: allowed === true };
  }

  async reserve(period: string, units: number, cap: number) {
    const rows = (await this.rpc("home_lookup_reserve", {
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
