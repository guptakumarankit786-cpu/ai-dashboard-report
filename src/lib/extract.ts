import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

export type TrackedBrand = { name: string; aliases: string[]; isOwn: boolean };
export type Mention = { brand: string; isOwn: boolean; position: number };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Finds tracked brands in an answer, ranked by where each first appears (1 = first). */
export function findMentions(answer: string, brands: TrackedBrand[]): Mention[] {
  const found = brands
    .map((b) => {
      const names = [b.name, ...b.aliases].filter(Boolean).map(escape).join("|");
      const m = new RegExp(`(?<![\\w])(?:${names})(?![\\w])`, "i").exec(answer);
      return m ? { brand: b.name, isOwn: b.isOwn, index: m.index } : null;
    })
    .filter((x) => x !== null)
    .sort((a, b) => a.index - b.index);
  return found.map((f, i) => ({ brand: f.brand, isOwn: f.isOwn, position: i + 1 }));
}

const SentimentSchema = z.object({
  scores: z.array(z.object({ brand: z.string(), sentiment: z.number().int().min(0).max(100) })),
});

/** Scores how positively the answer describes each mentioned brand, 0 (negative) to 100 (positive). */
export async function scoreSentiment(answer: string, brands: string[]): Promise<Map<string, number>> {
  // Sentiment is optional: without a Claude key the dashboard shows "—" for it.
  if (!brands.length || !process.env.ANTHROPIC_API_KEY) return new Map();
  const res = await new Anthropic().messages.parse({
    model: process.env.EXTRACTOR_MODEL ?? "claude-opus-5-5",
    max_tokens: 2000,
    output_config: { effort: "low", format: zodOutputFormat(SentimentSchema) },
    messages: [
      {
        role: "user",
        content: `Rate how positively this AI answer describes each brand, 0 = very negative, 50 = neutral, 100 = very positive.\nBrands: ${brands.join(", ")}\n\n<answer>\n${answer}\n</answer>`,
      },
    ],
  });
  return new Map((res.parsed_output?.scores ?? []).map((s) => [s.brand, s.sentiment]));
}
