import { claude } from "./claude";
import { gemini } from "./gemini";
import { openai } from "./openai";
import { perplexity } from "./perplexity";

// Add an engine: write one file implementing Engine and list it here.
export const ENGINES = [openai, perplexity, gemini, claude];

export const enabledEngines = () =>
  ENGINES.filter((e) => process.env[e.envKey] || (e.viaGateway && process.env.AI_GATEWAY_API_KEY));
