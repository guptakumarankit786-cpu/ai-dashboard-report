import { citation, postJson, route, type Engine } from "./types";

type Resp = {
  choices: { message: { content: string } }[];
  citations?: string[];
  search_results?: { url: string }[];
};

export const perplexity: Engine = {
  id: "perplexity",
  envKey: "PERPLEXITY_API_KEY",
  viaGateway: true,
  async run(prompt) {
    const api = route("PERPLEXITY_API_KEY", "https://api.perplexity.ai");
    const model = process.env.PERPLEXITY_MODEL ?? (api.gateway ? "perplexity/sonar" : "sonar");
    const r = await postJson<Resp>(
      `${api.base}/chat/completions`,
      { model, messages: [{ role: "user", content: prompt }] },
      { authorization: `Bearer ${api.key}` },
    );
    const urls = r.citations ?? r.search_results?.map((s) => s.url) ?? [];
    return { model, answer: r.choices[0]?.message.content ?? "", citations: [...new Set(urls)].map(citation) };
  },
};
