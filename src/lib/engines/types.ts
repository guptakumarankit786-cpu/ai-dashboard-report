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
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
}
