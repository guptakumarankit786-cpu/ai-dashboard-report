import { postJson, type Engine } from "./types";

type Resp = {
  candidates?: {
    content?: { parts?: { text?: string }[] };
    groundingMetadata?: { groundingChunks?: { web?: { uri: string; title?: string } }[] };
  }[];
};

export const gemini: Engine = {
  id: "gemini",
  envKey: "GEMINI_API_KEY",
  async run(prompt) {
    const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
    const r = await postJson<Resp>(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        contents: [{ parts: [{ text: prompt }] }],
        // Web search grounding; set GEMINI_GROUNDING=false where it isn't free (answers then come from model memory, no citations).
        ...(process.env.GEMINI_GROUNDING !== "false" && { tools: [{ google_search: {} }] }),
      },
      { "x-goog-api-key": process.env.GEMINI_API_KEY! },
    );
    const c = r.candidates?.[0];
    const answer = c?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    // Grounding URIs are Google redirect links; the chunk title holds the real source domain.
    const citations = (c?.groundingMetadata?.groundingChunks ?? [])
      .filter((g) => g.web)
      .map((g) => ({ url: g.web!.uri, domain: (g.web!.title ?? "").replace(/^www\./, "") }));
    return { model, answer, citations };
  },
};
