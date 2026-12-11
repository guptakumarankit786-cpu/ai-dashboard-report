# User research plan: AI visibility tracker

Drafted 2026-12-11. It builds on [REVERSE-ENGINEERING.md](REVERSE-ENGINEERING.md). That doc says what Deepsmith, Profound and Peec do; this plan finds out what buyers actually need before we build Phase 2.

## 1. Why now

We have a working scaffold: tracking, metrics and a dashboard. Section 5 of the teardown lists five bets for beating competitors:
- agency-first reporting
- SEO and AI in one view
- explaining the "why"
- closing the loop
- cheaper and transparent

Each bet costs weeks of build. This research tells us which ones buyers will pay for, and in what order, so we don't build all five on guesswork.

## 2. Objectives

1. **Jobs:** what job does a marketer "hire" an AI visibility tool for? Typical jobs are reporting to a boss or client, finding content gaps, and defending budget.
2. **Trust:** which metrics do they believe, and what proof makes a number credible? Raw answers? API capture or UI capture?
3. **Action:** after seeing a bad score, what do they do next, and where does that work happen today?
4. **Reporting:** how do agencies report AI visibility to clients today, and what does a "good" client report contain?
5. **Price and switching:** what do they pay now? What would make them switch from Peec, Profound or Deepsmith, or start using such a tool for the first time?
6. **Usability:** can a new user go from signup to a first useful insight without help?

## 3. The bets, and what would change our mind

| Bet | We are right if… | We are wrong if… |
|---|---|---|
| Agency-first: multi-client, white-label reports | Agencies spend hours a month building AI-visibility slides by hand | Agencies only report AI visibility ad hoc, or clients don't ask for it |
| SEO and AI in one view: GSC and GA4 next to AI metrics | People keep switching between Search Console and the AI tool, and want one story | They see the two as separate budgets, separate people, or separate reports |
| Explain the "why": which sources won each prompt | "OK, now what?" is the top complaint about current tools | They already know what to do and only want the score |
| Close the loop: gap, then content, then measured lift | They'd let the tool draft content, or at least briefs | They have writers and processes, and see tool-written content as a risk |
| Cheaper and transparent: API capture, raw answers shown | Price is a blocker, and raw answers raise trust | They distrust API answers ("not what users see") more than they value the price |

## 4. Methods and timeline

| Week | Method | Who | Output |
|---|---|---|---|
| 1 | Recruiting and screener | 12 participants | Booked sessions |
| 1–2 | Interviews, 45 min each | 6 agency, 6 in-house | Notes, recordings, quotes |
| 2 | Competitor walkthroughs (participants share their screen on the tool they use) | 3 to 4 current users of Peec, Profound or Deepsmith | Loved and hated features, workarounds |
| 3 | Usability test of our dashboard, 30 min each | 5 new participants on a live Supabase build with real data | Task success, friction points |
| 3 | Synthesis | Team | Report and a reordered Phase 2 roadmap |
| Optional | 10-question survey | 100+ via LinkedIn, SEO communities and newsletters | How common the top themes are, plus willingness to pay |

## 5. Participants

**Segment A: agencies (6).** SEO or content leads at agencies with 5 or more clients, who report monthly to those clients. Mix small (under 20 staff) and mid-sized (20–200).

**Segment B: in-house (6).** SEO, content or growth managers at SaaS or e-commerce brands where organic is a top-3 channel. Include at least 2 people who report to a CMO.

**Across both segments:**
- At least 3 people who pay for an AI visibility tool today.
- At least 3 people who have never used one.
- At least 2 people outside the US.

### Screener
1. What is your role, and how many people are on your marketing team?
2. Agency or in-house? If agency, how many clients do you report on monthly?
3. Has anyone (boss, client, CMO) asked you how your brand shows up in ChatGPT or other AI assistants? (Must answer yes, or "I've wondered myself.")
4. Which SEO and analytics tools do you use weekly? (Note GSC, GA4, Semrush, Ahrefs, and any AI visibility tools.)
5. Do you pay for an AI visibility tool today? Which one, and which plan?
6. Who signs off on new marketing tools you use? (Quota: at least half are the decision maker or a strong influencer.)

**Incentive:** a gift card of about $75, or 6 months free once we launch.

**Sources:** the agency's own client and partner network (with consent, and no client data shared), LinkedIn outreach, SEO Slack and Discord communities, and people who complain about competitors on Reddit or X.

## 6. Interview guide (45 min)

### Warm-up (5 min)
- Thanks, and how the session works: there are no right answers and we're not selling. Ask consent to record.
- "Tell me about your role and a normal week."

### Context: current workflow (10 min)
- "When did AI search first come up as something you needed to care about? Who raised it?"
- "Walk me through the last time you checked how your brand (or a client's) appears in ChatGPT or Perplexity. What did you do, step by step?"
  - *Probes:* What tool? How long did it take? What did you do with the result?
- "How do you report on organic performance today? Show me a recent report if you can."

### Deep dive: jobs, trust and action (20 min)
- **Job:** "If an AI visibility tool disappeared tomorrow, what would you lose?" (Users of a tool.) Or: "What would you need it to tell you to justify paying for it?" (Non-users.)
- **Trust:** "When a tool says you're mentioned in 40% of answers, what would make you believe that number? What would make you doubt it?"
  - *Probes:* Seeing the actual answers? How the prompts were chosen? Which engines are covered? Answers from the API vs. the consumer app?
- **Action:** "Imagine your visibility dropped 10 points this month. What do you do next? Who's involved?"
  - *Probes:* Where does that work happen (docs, Jira, CMS)? Would you want the tool to suggest content or write it?
- **SEO link:** "How do you connect this to Search Console and GA4 today, if at all? Does your boss see them as one story or two?"
- **Agencies only:** "How do you show AI visibility to a client today? What do clients ask about it? How long does that part of the report take you?"
- **Price:** "What do you pay for SEO tools per month in total? Where would an AI visibility tool fit in that budget? What price would feel too expensive to consider? What price would feel suspiciously cheap?"

### Reaction: concepts (10 min)
Show three concepts one at a time and ask "What's useful? What's missing? Would you pay more for this?":
1. **The current dashboard** with real data (headline numbers, trend, engines, leaderboard, sources, raw answers).
2. **A mockup of a "Why you lost this prompt" panel:** the sources that won and the actions to take.
3. **A mockup of a white-label monthly client report**, as PDF or link (agency participants), or a CMO one-pager (in-house participants).

Rank exercise: "If we could build only one of these next, which one?"

### Wrap-up (5 min)
- "What's the one thing a tool like this must never get wrong?"
- "What did we not ask that we should have?"
- "Can we follow up when we have a beta?"

**Interviewer rules:** ask about past behaviour, not future intentions. Follow "why" at most three levels deep. Don't explain or defend the product. Capture exact quotes.

## 7. Usability test (week 3, 30 min, 5 participants)

The build must be live with real Supabase data and at least 2 engines configured.

| # | Task | Success when | Watch for |
|---|---|---|---|
| 1 | Sign up and create a project for your own brand, with 2 competitors | Project created in under 3 min, without help | Is the "other names" field understood? Domain format errors? |
| 2 | Add 5 prompts a buyer would ask about your category | 5 sensible, non-branded prompts added | Do they write branded prompts? Do they need prompt suggestions? |
| 3 | Run the tracking and tell me how visible you are | States the visibility % and the trend correctly | Waiting during "Run now", which has no progress shown today |
| 4 | Which competitor is beating you, and on which engine? | Correct answer from the leaderboard and engine bars | Reading the chart: legend vs. end labels |
| 5 | Find out why you weren't mentioned for one prompt | Opens the raw answer and the cited sources | Do they find "Latest answers"? Do they expect a per-prompt drill-down? |
| 6 | Pause one prompt and delete another | Both done; they notice that delete is permanent | Accidental data loss, since delete also removes that prompt's run history |

**Metrics per task:** success (yes, partial or no), time, number of help requests, and a 1–5 ease rating. After the session, a SUS questionnaire and one question: "Would you use this instead of what you use today? Why?"

## 8. Synthesis

1. **Debrief within 24 hours** of each session: top 3 surprises and the strongest quotes.
2. **Affinity mapping:** one observation per sticky note, clustered into themes on a whiteboard.
3. **Jobs to be done:** write the 3–5 jobs as "When ___, I want to ___, so I can ___."
4. **Bet scorecard:** mark each bet in section 3 as confirmed, mixed or rejected, with evidence counts (for example, "8 of 12 hand-build AI slides").
5. **Impact/effort matrix:** plot candidate features and reorder Phase 2 in REVERSE-ENGINEERING.md.

## 9. Deliverables

- [ ] Screener and booking form
- [ ] 12 interview notes and recordings, stored with consent
- [ ] Mockups for concepts 2 and 3
- [ ] Usability test results table and SUS score
- [ ] Synthesis report: themes, jobs, bet scorecard, recommendations
- [ ] 10–15 key quotes, for the team and for website copy
- [ ] Updated roadmap (section 6 of REVERSE-ENGINEERING.md)

## 10. Risks

- **Selection bias:** recruiting only through our own network overweights agencies like ours. Hit the in-house quota through cold outreach.
- **Leading the witness:** concept mockups can anchor people. Always run the open questions before showing concepts.
- **Privacy:** participants may screen-share client dashboards. Ask them to hide client names, and don't record client data.
