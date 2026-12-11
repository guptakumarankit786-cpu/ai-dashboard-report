import { citation, postJson, type Engine } from "./types";

type Resp = {
  choices: { message: { content: string } }[];
  citations?: string[];
  search_results?: { url: string }[];
};

export const perplexity: Engine = {
  id: "perplexity",
  envKey: "PERPLEXITY_API_KEY",
  async run(prompt) {
    const model = process.env.PERPLEXITY_MODEL ?? "sonar";
    const r = await postJson<Resp>(
      "https://api.perplexity.ai/chat/completions",
      { model, messages: [{ role: "user", content: prompt }] },
      { authorization: `Bearer ${process.env.PERPLEXITY_API_KEY}` },
    );
    const urls = r.citations ?? r.search_results?.map((s) => s.url) ?? [];
    return { model, answer: r.choices[0]?.message.content ?? "", citations: [...new Set(urls)].map(citation) };
  },
};
