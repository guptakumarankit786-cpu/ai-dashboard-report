import Anthropic from "@anthropic-ai/sdk";
import { citation, type Engine } from "./types";

export const claude: Engine = {
  id: "claude",
  envKey: "ANTHROPIC_API_KEY",
  async run(prompt) {
    const client = new Anthropic();
    const model = process.env.CLAUDE_ENGINE_MODEL ?? "claude-opus-5-5";
    const messages: Anthropic.MessageParam[] = [{ role: "user", content: prompt }];
    let text = "";
    const urls = new Set<string>();

    // A long web-search turn can pause; send it back to let the server continue (max 3 times).
    for (let i = 0; i < 3; i++) {
      const res = await client.messages.create({
        model,
        max_tokens: 16000,
        tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 5 }],
        messages,
      });
      if (res.stop_reason === "refusal") throw new Error("claude refused the prompt");
      for (const b of res.content) {
        if (b.type !== "text") continue;
        text += b.text;
        for (const c of b.citations ?? []) if ("url" in c && c.url) urls.add(c.url);
      }
      if (res.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: res.content });
    }
    return { model, answer: text, citations: [...urls].map(citation) };
  },
};
