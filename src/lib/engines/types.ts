export type Citation = { url: string; domain: string };

export type EngineResult = { model: string; answer: string; citations: Citation[] };

export type Engine = {
  id: string;
  /** Engine is enabled only when this env var is set. */
  envKey: string;
  run(prompt: string): Promise<EngineResult>;
};

export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function citation(url: string): Citation {
  return { url, domain: domainOf(url) };
}

export async function postJson<T>(url: string, body: unknown, headers: Record<string, string>): Promise<T> {
  // Retry rate limits and overloads (common on free tiers), honouring Retry-After when given.
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
    });
    if (res.ok) return res.json() as Promise<T>;
    if (![429, 500, 503].includes(res.status) || attempt === 3) throw new Error(`${res.status} ${await res.text()}`);
    const wait = Number(res.headers.get("retry-after")) * 1000 || 2000 * 2 ** attempt;
    await new Promise((r) => setTimeout(r, Math.min(wait, 30_000)));
  }
}
