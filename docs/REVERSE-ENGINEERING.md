# Reverse engineering: Deepsmith, Profound, Peec

Researched 2026-12-11 from public marketing and pricing pages. These are vendor claims; demo numbers on their sites are illustrative.

## 1. What the category is

These are "AI search visibility" (GEO/AEO) tools. You give them a brand, its competitors, and a set of prompts. They ask AI engines those prompts on a schedule and measure whether your brand appears, where it appears, how it is described, and which sources the answer cites. The more advanced ones then help you fix the gaps (content, actions).

## 2. Feature matrix

| Capability | Deepsmith | Profound | Peec | Us (target) |
|---|---|---|---|---|
| Prompt tracking on a schedule | Yes | Daily | Daily | Daily or weekly per project |
| Auto-suggested prompts | Discover Prompts | From config and Prompt Volumes | From website, user approves | From website, GSC queries and competitors |
| Prompt search volume | No | Yes (panel data, 1.5B+ prompts) | No | GSC queries and keyword tools as a proxy |
| Mention rate / visibility | Yes | Yes | Yes | Yes |
| Position in answer | No | Rank vs. competitors | Yes | Yes |
| Sentiment | No | Yes | Yes (0-100) | Yes, plus reasons |
| Share of voice | Yes | Yes | Yes | Yes |
| Citations / sources | Yes, mapped to pages | Yes, with authority | Yes, classified by type | Yes, by domain, page and type |
| Brand perception / false claims | No | FactCheck | Yes | Yes |
| Competitor leaderboard | Yes | Yes | Yes | Yes |
| Content gap → article generation | Yes (core strength) | AI Marketer and Agents | Agent drafts fixes | Phase 2 |
| CMS publishing | WP, Webflow, Sanity and others | Yes | No | Phase 3 |
| AI crawler / bot analytics | No | Yes (server logs) | Yes | Phase 3 |
| AI referral traffic | No | Yes | GA4 connector | GA4 (we already use it) |
| Shopping visibility | No | Yes | Yes | Later |
| Multi-country | Enterprise | Yes | Yes | Yes |
| Agency / multi-client | Workspaces | Enterprise | Separate pricing | **Core: white-label client reports** |
| API / MCP / Looker | Webhooks | API on Enterprise | API, MCP, Looker | API, then MCP |

### Engines tracked
- **Deepsmith:** ChatGPT, Perplexity, Gemini, Claude and Google AI Mode; Enterprise adds AI Overviews, Grok, Meta AI, Copilot and DeepSeek.
- **Profound:** 9 to 11 engines, captured from the consumer front ends rather than APIs.
- **Peec:** ChatGPT, Perplexity, AI Overviews, AI Mode, Gemini, Bing, Meta AI, Naver and ERNIE; Enterprise adds API models.

### Pricing anchors
- **Deepsmith:** $99, $199 and $399 per month, by number of engines and prompts.
- **Peec:** $95 (50 prompts, 3 models), $245 and $495 per month.
- **Profound:** Enterprise only; it dropped its $399 and $499 plans in September 2026.

## 3. How the metrics are almost certainly computed

One "run" = one prompt × one engine × one country × one date, giving one answer.

| Metric | Formula |
|---|---|
| Visibility / mention rate | runs where the brand is mentioned ÷ total runs |
| Citation rate | runs that cite a brand-owned URL ÷ total runs |
| Position | average rank of the brand among the brands named in the answer, counting only answers that mention it (1 = first) |
| Share of voice | brand mentions ÷ (brand + all tracked competitor mentions) |
| Sentiment | an LLM classifier scores how the brand is described, 0-100, averaged |
| Citation share by source | citations to a domain ÷ all citations; domains classified (own, competitor, UGC, editorial, review, reference) |

Every metric can be sliced by engine, topic or tag, country, persona and date. Each also gets period-over-period change.

## 4. Inferred architecture

```
Project (brand, domain, competitors, countries, personas)
   │
   ├─ Prompt generator (LLM reads site and GSC, suggests prompts by topic and intent; user approves)
   │
   ├─ Scheduler (daily/weekly) ──► Run queue
   │
   ├─ Engine runners
   │     API-based:  OpenAI (web search), Perplexity Sonar, Gemini (grounding), Claude (web search), Grok, DeepSeek
   │     UI-based:   ChatGPT UI, Google AI Overviews / AI Mode (headless browser or SERP API)
   │
   ├─ Raw store: full answer text, citations, model, timestamp
   │
   ├─ Extractor (cheap LLM with structured output):
   │     brands mentioned, their order, sentiment per brand, claims, cited URLs
   │
   ├─ Aggregates (daily rollups per project/engine/topic)
   │
   └─ Dashboard, reports, recommendations, content agent
```

**Key design choice: API versus UI capture.** API answers can differ from what consumers see in the ChatGPT app or Google. Profound sells UI capture as its moat. UI capture costs more, breaks more often and carries terms-of-service risk.

**Plan:** start with API capture plus a SERP API for AI Overviews and AI Mode, then add UI capture later for the engines where the two differ most.

## 5. Where we can be better

1. **Built for agencies from day one.** Multi-client workspaces and white-label monthly PDF or link reports. That is our actual workflow; competitors charge extra for it or hide it in Enterprise.
2. **SEO and AI in one view.** We already pull GA4 and GSC. We can put GSC queries next to AI prompts, and AI referral traffic next to visibility. No one ties classic SEO to AI visibility well.
3. **Explain the "why", not only the score.** For every lost prompt, show which sources the engine cited instead and what those pages say. Then turn that into a ranked action (Peec has the start of this).
4. **Close the loop.** Gap → brief or article (Deepsmith's strength) → publish → measure the lift on the same prompts.
5. **Cheaper and transparent.** API-first capture keeps cost per run low. We show the raw answers so clients trust the numbers.

## 6. Proposed build phases

**Phase 1, MVP (track and report)**
- Projects: brand, domain, competitors, country
- Prompts: manual entry and LLM suggestions from the website
- Runners for 4 engines: ChatGPT (OpenAI API with web search), Perplexity (Sonar), Gemini (grounding) and Claude (web search)
- Extractor and the metrics in section 3
- Dashboard: overview, prompts, competitors and sources tabs; raw answer viewer
- Scheduled daily runs

**Phase 2, insight and action**
- Google AI Overviews and AI Mode via a SERP API
- Brand perception and false claims
- Recommendations engine
- GSC and GA4 integration
- White-label client report

**Phase 3, close the loop**
- Content briefs and drafts
- CMS publish
- AI crawler log analytics
- API and MCP
- Multi-country and personas

## 7. Decisions (2026-12-11)
- **Stack:** Next.js and Supabase (Postgres plus auth), with a background worker for scheduled runs.
- **Audience:** public SaaS from day one. Phase 1 therefore also needs signup, multi-tenant workspaces (orgs, then projects) and billing (Stripe).
- **Engines:** as many as possible.
  - Phase 1 core: ChatGPT, Perplexity, Gemini and Claude.
  - Close behind: Grok, DeepSeek, Mistral, and Google AI Overviews and AI Mode via a SERP API.
  - Runners sit behind one interface, so adding an engine means adding one file.
- **Still needed:** API keys for each engine and a SERP API provider.
