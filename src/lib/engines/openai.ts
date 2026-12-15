import { citation, postJson, route, type Engine } from "./types";

type Resp = {
  output: { type: string; content?: { type: string; text?: string; annotations?: { type: string; url?: string }[] }[] }[];
};

export const openai: Engine = {
  id: "chatgpt",
  envKey: "OPENAI_API_KEY",
  viaGateway: true,
  async run(prompt) {
    const api = route("OPENAI_API_KEY", "https://api.openai.com/v1");
    const model = process.env.OPENAI_MODEL ?? (api.gateway ? "openai/gpt-5.4-mini" : "gpt-5");
    const r = await postJson<Resp>(
      `${api.base}/responses`,
      { model, input: prompt, tools: [{ type: "web_search" }] },
      { authorization: `Bearer ${api.key}` },
    );
    const parts = r.output.filter((o) => o.type === "message").flatMap((o) => o.content ?? []);
    const answer = parts.map((p) => p.text ?? "").join("");
    const urls = parts.flatMap((p) => p.annotations ?? []).filter((a) => a.type === "url_citation" && a.url).map((a) => a.url!);
    return { model, answer, citations: [...new Set(urls)].map(citation) };
  },
};
