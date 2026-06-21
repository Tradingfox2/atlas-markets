# Atlas Markets — Deep Research Synthesis
**Generated:** 14 June 2026 | **Sources:** 7 parallel specialist agents (Pulse · LitReview · CISO · CMO · CFO · CPO · Compliance)

---

## Table of Contents
1. [Executive Summary](#1-executive-summary)
2. [Financial Analysis Methodology](#2-financial-analysis-methodology)
3. [Security Architecture](#3-security-architecture)
4. [Market Intelligence](#4-market-intelligence)
5. [Go-to-Market Strategy](#5-go-to-market-strategy)
6. [Product Strategy & Roadmap](#6-product-strategy--roadmap)
7. [Unit Economics & Financial Model](#7-unit-economics--financial-model)
8. [Regulatory & Compliance Framework](#8-regulatory--compliance-framework)
9. [Priority Action Plan](#9-priority-action-plan)

---

## 1. Executive Summary

Atlas Markets occupies a **structurally underserved position**: the $300→$24,000/yr pricing chasm between consumer tools (Simply Wall St, Morningstar) and institutional terminals (Bloomberg, Refinitiv). The methodology to fill it is academically validated, the regulatory path is clear, and the go-to-market is executable by a single founder.

**The five things that determine success:**

1. **Never personalise recommendations** — the entire MiFID II + SEC publisher's exclusion regulatory shield collapses the moment any output tells one user what *they* should buy. This is a permanent product policy, not a feature flag.
2. **Ship a credit/quota system before the first paying user** — uncapped Claude API usage at 250+ analyses/month per Pro user can invert gross margin; at 800 calls/month a Pro user costs €24 against €30 revenue.
3. **Build AI that cites its sources** — the market has learned to distrust LLM financial analysis (41% false information rate cited in industry press). "Auditable AI" with inline data citations to FMP/EDGAR is the differentiator, not "AI-powered."
4. **Own "Investor Intelligence" as a category** — not stock screener, not portfolio tracker. The slot between raw data complexity and social opinion is unoccupied at retail price points.
5. **Store daily pillar scores from day one** — a time series of your proprietary scoring history is a data moat no third-party vendor can sell. Starting this costs almost nothing; the regret of not having two years of history is very high.

---

## 2. Financial Analysis Methodology

*Source: LitReview agent — academic literature on validated financial scoring*

### 2.1 The Scoring Engine Is Academically Grounded

The five pillars Atlas Markets uses map directly to the most durable findings in financial research:

| Atlas Pillar | Academic Foundation | Key Source |
|---|---|---|
| Profitability | Novy-Marx (2013) Gross Profitability Premium; FF5 profitability factor (RMW) | Fama & French (2015) |
| Growth | Earnings revision signal; revenue momentum | Jegadeesh & Titman (1993) |
| Financial Health | Piotroski F-score (9 binary signals from statements) | Piotroski (2000), JAR |
| Cash Generation | Sloan accruals anomaly; FCF quality signal | Sloan (1996), AR |
| Valuation | EV/EBITDA vs P/E vs DCF; warranted multiples | Liu, Nissim & Thomas (2002) |

### 2.2 The Piotroski F-Score — Build This First

Joseph Piotroski's 9-point F-score (2000) is the single most build-ready academic model. It uses 9 binary signals from public financial statements:

**Profitability signals (4):** ROA positive · ROA improvement YoY · Operating cash flow positive · Accruals (CFO > ROA — "cash beats earnings")

**Leverage/liquidity signals (3):** Long-term debt ratio decreased · Current ratio increased · No new shares issued

**Operating efficiency signals (2):** Gross margin increased · Asset turnover increased

Score 0–9. High-score (7–9) firms among high book-to-market stocks outperformed low-score firms by ~7.5% annually in the original study. This maps directly to Atlas Markets' Financial Health pillar.

### 2.3 Add These Complementary Scores

| Model | What It Detects | Signals Used |
|---|---|---|
| **Altman Z-Score** | Bankruptcy/distress risk (validated 50+ years, internationally) | Working capital/assets, retained earnings/assets, EBIT/assets, market cap/liabilities, sales/assets |
| **Beneish M-Score** | Earnings manipulation / accounting fraud | DSRI, GMI, AQI, SGI, DEPI, SGAI, LVGI, TATA (8 variables from statements) |
| **Sloan Accruals** | Earnings quality — high accruals = lower future returns | (Net income − operating cash flow) / total assets |

**Implementation note:** Run M-Score as a "red flag gate" — if a stock flags potential manipulation, display a warning on the analysis screen regardless of pillar scores. This is a differentiator no retail tool currently offers prominently.

### 2.4 The Six-Factor Quant Model — Use the Robust Core Only

The "factor zoo" literature (Harvey, Liu & Zhu 2016; Hou, Xue & Zhang 2020) shows 300+ published factors collapse under multiple-testing correction. **Only four factors survive rigorous replication:**

| Factor | Evidence Strength | Source |
|---|---|---|
| **Value** (book-to-market, EV/EBITDA) | Strong | Fama-French (1992, 2015) |
| **Quality / Profitability** (gross profit/assets) | Strong | Novy-Marx (2013); Asness "Quality Minus Junk" |
| **Momentum** (12-1 month return) | Strong | Jegadeesh-Titman (1993); Carhart (1997) |
| **Low Volatility** (beta, idiosyncratic vol) | Moderate-Strong | Multiple sources; behavioural explanation |

Size (small-cap premium) is weakened post-publication and post-2000. Growth as a standalone factor has mixed evidence — it works best combined with Quality to avoid "growth traps." **The Atlas six-factor model is well-grounded; just ensure factor weights are disclosed to Pro users.**

### 2.5 Valuation: DCF vs Multiples

Research consensus (Liu-Nissim-Thomas 2002; Damodaran): **EV/EBITDA and forward P/E produce comparable accuracy to DCF at far less estimation error.** DCF's terminal value drives 60–80% of calculated value and is extremely sensitive to assumptions — ideal for Pro-tier "what-if" modelling, not for generating a definitive Valuation pillar score.

**Recommended architecture:**
- **Valuation pillar score:** composite of relative multiples vs sector/history (EV/EBITDA, P/E, EV/Sales, P/FCF — each percentile-ranked vs sector peers)
- **Pro DCF model:** full user-adjustable DCF with sensitivity table (base/bull/bear), disclosed as a scenario tool not a price target

### 2.6 LLM Integration — Use for Extraction, Not Oracle

Recent research (Gu-Kelly-Xiu 2020 on ML; Lopez-Lira & Tang 2023 on ChatGPT) shows:
- ML improves factor-return prediction but gains concentrate in nonlinear interactions and are hard to interpret
- LLMs hallucinate on financial data at material rates
- NLP on filings/earnings calls (Loughran-McDonald sentiment) is well-validated

**The right role for Claude in Atlas Markets:** extraction and explanation, not scoring oracle. The 5-pillar + 6-factor scores are computed deterministically from financial data. Claude explains what the scores mean, surfaces qualitative signals from filings, and answers user questions. **This separation is both safer (regulatory) and more accurate (academic).**

### 2.7 Retail Comprehension — Design Implication

Lusardi & Mitchell (2014): financial literacy is low globally and directly degrades retail decision quality. Barber & Odean (2000, 2001): overconfident retail traders underperform.

**Design implication (academically supported):** A 0–100 composite score with plain-language drivers and visual cues outperforms exposing raw factor loadings. The progressive disclosure architecture (Explore → Inform → Pro) is aligned with the comprehension research — show the number first, the drivers second, the raw factors third.

### 2.8 Verification Search Strings (for future Consensus/Scholar runs)

```
("F-score" OR Piotroski) AND ("value investing" OR "book-to-market") AND returns
("Z-score" OR Altman) AND ("bankruptcy" OR "financial distress") AND prediction
("M-score" OR Beneish) AND ("earnings manipulation" OR fraud) AND detection
("factor zoo" OR "multiple testing") AND ("anomalies" OR "cross-section of returns")
(LLM OR "large language model") AND ("financial statement" OR "earnings call") AND prediction
("financial literacy" OR "investor comprehension") AND (disclosure OR presentation) AND decision
```

---

## 3. Security Architecture

*Source: CISO advisor — FAIR risk quantification, threat modelling, implementation priorities*

### 3.1 Risk Profile

**Moderate, not severe.** No money custody, no trading execution, no custody of financial assets. Real Annual Loss Exposure:
- Claude quota abuse: ~**$8k/yr** (60% probability × $2k–$25k loss range)
- GDPR credential-stuffing incident: ~**$4k/yr** (15% × $20k response cost)
- Everything else: sub-$2k ALE

**Spend effort where the dollars are: rate limiting and key management beat fancy auth.**

### 3.2 Full Threat Model

| Threat | Likelihood | Worst Case | Priority |
|---|---|---|---|
| Claude endpoint quota abuse | **High** | Anthropic bill blowout — the #1 financial risk | P0 |
| Third-party API key theft (FMP/Polygon/Anthropic) | **High** | Surprise bill + data scraping | P0 |
| Credential stuffing | **High** | Account takeover + GDPR breach notification | P1 |
| IDOR on watchlists | **Medium** | Another user's preference/PII data exposed | P1 |
| XSS via Claude output | **Medium** | Session theft — Claude returns HTML rendered unsanitised | P1 |
| Stripe webhook forgery | **Medium** | Free users granted Pro tier | P1 |
| Secrets in git history | **Medium** | Full API key compromise | P0 |
| Data scraping | **Medium** | IP/cost loss | P2 |

### 3.3 Authentication Architecture

**Do not hand-roll JWT rotation.** Use a managed provider: Clerk, Supabase Auth, or Auth.js with a database adapter.

- **Token model:** short-lived access JWT (10–15 min) + rotating refresh token in **HttpOnly, Secure, SameSite=Lax cookie** — never `localStorage` (XSS-readable)
- **FastAPI** validates JWT signature via provider's JWKS endpoint on each request
- **Passwords (if self-hosted):** Argon2id. Never SHA-anything.
- **Credential stuffing defence:** 5 login attempts/min/IP, exponential backoff, HaveIBeenPwned k-anonymity API check at signup
- **MFA:** TOTP optional for all, **strongly nudged for Pro** — no SMS (SIM-swap risk)
- **OAuth social login:** Google sign-in reduces password-handling liability; treat email as identity key, handle account-linking carefully

### 3.4 Claude Endpoint Protection (Highest Priority)

```
Per-tier hard rate limits enforced server-side in Redis:
  Free:  5 analyses/day
  Plus:  100 analyses/day
  Pro:   1,000 analyses/day

Hard monthly spend ceiling → HTTP 402 "quota exceeded" response
Max input token length cap (prevent prompt-stuffing attacks)
Prompt injection hygiene: user text never reaches Claude with system-instruction authority
Sanitise all Claude output before rendering → prevents XSS via AI-generated HTML/markdown
```

**Cache architecture to cut AI COGS 40–60%:** identical ticker analysis within 24h served from Redis cache at zero marginal Anthropic cost.

### 3.5 Finance API Keys — Never Touch the Browser

All FMP/EODHD/Polygon/MarketAux/CoinGecko calls go **server-side from FastAPI only**. No finance API key ever appears in a client bundle, environment variable exposed to the frontend, or API response to the browser. Cache responses aggressively in Redis to cut both cost and scraping surface area.

### 3.6 Payment Security — PCI-DSS SAQ A

Use **Stripe.js + Stripe Checkout or Payment Elements** so card data goes directly from browser to Stripe — it never hits your server. This is the single biggest compliance win: it keeps you in **PCI-DSS SAQ A** (lightest scope, self-assessment only).

```
Store only:  stripe_customer_id, stripe_subscription_id
Store never: card number, CVV, expiry, full PAN, bank account details

Webhook security:
  - Verify Stripe-Signature header on every webhook
  - Tier upgrades driven ONLY by verified webhook events
  - Never trust client-side claims of payment status
```

### 3.7 Infrastructure Security

**Secrets management:** platform env vars (Vercel + Railway/Render) are sufficient for a solo founder. `gitleaks` scan of full git history now — rotate any key ever committed. Graduate to Doppler or AWS Secrets Manager at first hire.

**Vercel security headers (add to `next.config.ts`):**
```
Strict-Transport-Security: max-age=31536000; includeSubDomains
Content-Security-Policy: default-src 'self'; connect-src 'self' https://api.stripe.com https://api.anthropic.com; frame-src https://js.stripe.com
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
```

**FastAPI hardening:**
- Strict CORS allowlist (your Vercel domains only — no `*`)
- Pydantic validation on every input endpoint
- Disable `/docs` and `/redoc` in production (`app = FastAPI(docs_url=None, redoc_url=None)`)
- `pip-audit` + Dependabot for dependency scanning

### 3.8 GDPR Technical Measures (Article 32)

- TLS 1.2+ everywhere (enforced by Vercel/hosting)
- Disk encryption at rest (default on Railway/Render/RDS — verify it is enabled)
- Row-level ownership enforcement on all user data tables (prevents IDOR)
- Access logging for personal data queries
- Tested backup and restore procedure (test monthly)
- Build delete-account and export-my-data endpoints before launch — retrofitting is painful

### 3.9 Incident Response (1-Person Plan)

Keep this to one page. Pre-write the customer breach email template before launch.

1. **Detect** (target MTTD < 24h): set spend alerts on Anthropic/FMP dashboards; monitor failed-login spike alerts; error-rate monitoring
2. **Contain**: rotate compromised key/secret; revoke all active sessions; disable affected endpoint
3. **Assess**: what data? whose data? EU residents involved?
4. **Notify**: EU personal data breached → supervisory authority within **72 hours**; affected users if high risk
5. **Recover**: restore from backup; 5-line postmortem document

### 3.10 Security Priority Roadmap

**Do first (ship before first paid user — covers ~80% ALE):**
1. All finance API calls server-side only + secrets in env vars + `gitleaks` history scan
2. Per-tier Redis rate limiting + hard monthly spend cap on Claude endpoint
3. Stripe.js / Checkout (SAQ A) + webhook signature verification
4. Managed auth provider + HttpOnly cookie tokens + row-level ownership (kills IDOR)

**Do second (first 90 days):**
5. Edge security headers + strict CORS + disable prod API docs
6. Login rate limiting + breached-password check at signup + TOTP MFA for Pro
7. GDPR baseline: privacy policy, cookie CMP, DPAs, delete/export endpoints, 72h response plan
8. Claude output sanitisation (DOMPurify or equivalent) + prompt injection guards

**Do third (post-€5k MRR):**
9. Cloudflare bot protection / scraping defence
10. SOC 2 Type 1 prep — only when a prospect blocks a deal on it
11. Secrets manager (Doppler/AWS) — at first hire

---

## 4. Market Intelligence

*Source: Pulse agent — web research across fintech review sites, comparison blogs, product discourse*

### 4.1 The Pricing Chasm Is Real and Unowned

| Tool | Price/yr | Category |
|---|---|---|
| Simply Wall St | ~$120 | Consumer |
| Morningstar | ~$199 | Consumer/Pro |
| Seeking Alpha Premium | ~$299 | Consumer |
| Koyfin Pro | ~$588–$948 | Semi-Pro |
| FactSet/Bloomberg | $6,000–$24,000 | Institutional |

**Atlas Markets at €120/€360/yr sits in the exact white space.** No credible product occupies the $300–$6,000 range with professional-grade methodology at consumer-grade explainability.

### 4.2 Top Retail Investor Pain Points

1. **Tool fragmentation** — users stitch together Koyfin + TradingView + news tool (~$135/mo) to approximate one terminal. "No single pane of glass."
2. **Morningstar UX** — 1.9/5 Trustpilot; complaints about site speed, clunky interface, cancellation friction
3. **Simply Wall St free-tier walls** — "hitting monthly report limits" and "feeling pushed to upgrade" without understanding the value
4. **Bloomberg/Eikon are economically out of reach** — ~$24,240/user/year, no retail tier
5. **Beginners find legacy screeners overwhelming** — Finviz, TIKR positioned as too complex without guidance

### 4.3 Top Professional/Active-Trader Pain Points

1. **Over-simplified valuation models** — Simply Wall St's Snowflake is too simple for real underwriting; professionals want the assumptions behind the number
2. **No public API / data export** — Koyfin "does not offer a public API," financials "restricted from download by the data vendor"; quants can't pipe data into their own models
3. **Rate-limited and locked out during volatile sessions** — algo traders particularly affected
4. **Backtesting integrity** — pros want real historical snapshots free of survivorship bias; most retail tools fail this

### 4.4 Security Expectations (Hardened Post-2024)

- **"Credentials never stored"** and read-only API access are now **table stakes**, not differentiation
- Optional **statement-import (no broker connection) mode** is a genuine trust signal
- Local-first / open-source verifiability is a post-breach selling point (Rotki, Ghostfolio users cite this)
- REST API vulnerabilities named as "primary attack vector" in financial apps; users are now aware
- Absence of read-only / no-credential-storage is **disqualifying**, not a differentiator

### 4.5 Willingness to Pay

- Clear sweet spot: **sub-$300/year** converts; $499+/year requires portfolio-size justification
- r/fatFIRE cohort (~$5M portfolio) is far more fee-tolerant than r/personalfinance
- **What people actually pay for:** signal + community, not raw data (Seeking Alpha: "the comments section is what makes it worth paying for")
- Community + AI synthesis is therefore a higher-willingness-to-pay combination than data + charts alone

### 4.6 Most-Demanded Missing Features

1. **Unified terminal** — fundamentals + charts + portfolio + tax in one place (the TradingView gap)
2. **Auditable AI research** — LLM analysis grounded in EDGAR/IR/transcripts with **source citations on every claim**. New entrants (Leni, Fey, R0Y) compete explicitly on "auditability"
3. **Forensic screening** — working-capital/receivables, FCF trends, share-dilution detection
4. **Mobile + open API** — both Koyfin and Fiscal.ai are web-only with no API; this combination is where every competitor individually falls short

### 4.7 Competitor Weakness Map

| Competitor | Core Weakness |
|---|---|
| **Bloomberg/Eikon** | Price — no retail tier. Pure incumbency, no innovation pressure |
| **TradingView** | Charts-only; no fundamentals, no portfolio, no AI synthesis; per-chart indicator/alert limits |
| **Morningstar** | UX speed, clunky interface, 1.9/5 Trustpilot, cancellation friction |
| **Simply Wall St** | Over-simple valuation; aggressive free-tier limits; explanations summarise, don't teach |
| **Seeking Alpha** | Value lives in community/comments, not the product itself; quality variance of crowd-sourced analysis |
| **Koyfin** | No public API, restricted data export, no mobile app, reported downtime, shallow crypto |
| **Fiscal.ai / FinChat** | Web-only, thin micro-cap/international coverage, no technical analysis |

---

## 5. Go-to-Market Strategy

*Source: CMO advisor*

### 5.1 The Story That Wins

> *"Bloomberg built a terminal for professionals. Robinhood built a casino for beginners. Nobody built the serious tool for the person in the middle who reads the 10-K but doesn't know how to model free cash flow."*

Own that person. Every channel, every piece of content, every product decision either serves this story or it doesn't belong.

**Headline to lock, never change:** `"Know why you own it."`

### 5.2 Three ICPs

**Primary — Sofia, 31, Berlin ("The Informed Amateur")**
- Software engineer, €85k salary, €40k invested across Degiro + ETF broker
- Reads financial Twitter, bounced off Simply Wall St's snowflake chart
- JTBD: *"I want to know if I actually have a reason to own this stock, or if I'm just convincing myself"*
- WTP: €8–15/mo — already pays for Spotify, Netflix, news subscription
- Acquisition: SEO, Reddit (r/eupersonalfinance, r/ValueInvesting), YouTube

**Secondary — Marco, 38, Amsterdam ("The Chart Trader Missing Fundamentals")**
- Active TradingView user, burned holding through earnings on deteriorating balance sheets
- JTBD: *"I want to know if fundamentals support the chart setup before I size in"*
- WTP: €25–35/mo — treats it as cost of doing business
- Acquisition: TradingView creator partnerships, LinkedIn, YouTube

**Tertiary — Segment C ("The Light-Touch Professional")**
- Independent RIA or family office analyst needing client-explainable outputs
- FactSet is overkill; wants something to screenshot and email clients
- Comes via word-of-mouth once product has credibility — do not drive launch messaging here

### 5.3 Category to Create: "Investor Intelligence"

**Not:** stock screener · portfolio tracker · research platform — all crowded, commoditised.

**"Investor Intelligence"** — the space between raw data complexity (Bloomberg) and social opinion (Reddit/Seeking Alpha) where structured, explainable, individual-grade analysis lives. No one has planted a flag there at the retail price point.

Three attributes that define the category:
1. Institutional-grade methodology, not institutional-grade complexity
2. Explanation as a first-class feature, not a tooltip
3. Progressive depth that grows with the investor

**Category creation playbook:** name it explicitly in all owned content; publish a manifesto post; get 3–4 respected investing-education voices to co-sign the framing; repeat the vocabulary until others use it without prompting.

### 5.4 Positioning Per Competitor

- **vs Simply Wall St:** "Simply Wall St shows you a snowflake and calls it analysis. Atlas Markets shows you the same five-pillar score and then teaches you what it means so you can disagree with it intelligently."
- **vs TradingView:** "TradingView owns the chart. Atlas Markets owns the question the chart cannot answer: Is the business actually good? These are complements, not competitors."
- **vs Bloomberg:** "Bloomberg assumes you already know what you're looking at. Atlas Markets assumes you're smart enough to learn. Institutional-grade analysis, built for humans."

### 5.5 Channel Mix (Ranked for 1 Founder)

1. **Long-form SEO articles** — "how to analyze [TICKER] fundamentally" — compound, zero CAC once indexed. Target: 2–3 articles/week. Host on Atlas domain (not Medium). Optimise for "how to analyze [company name]" for top 200 most-searched tickers.
2. **Reddit seeding** — r/investing, r/stocks, r/eupersonalfinance, r/ValueInvesting, r/options — 90 days of genuine fundamental breakdowns *before* mentioning Atlas by name. Profile bio link converts at rates no paid ad matches.
3. **YouTube** — "I ran [company] through a 5-pillar analysis" format — show the product, show the thinking. 1 video/week. Search long-tail compounds from month 3–4.
4. **LinkedIn** — for Segment C; weekly analysis post with public breakdown + link. Segment C finds products through peer recommendations, not Reddit.
5. **TradingView creator partnerships** — 10–20 mid-tier creators (5k–50k followers) with free Pro access; complementary framing "you own the charts, we own the fundamentals"
6. **Paid acquisition** — **do not start until Month 4**. Organic must prove the message first. Paid only for Pro retargeting once organic signal confirms what converts.

### 5.6 Freemium Conversion Gates

| Tier | What's Included | Upgrade Trigger Copy |
|---|---|---|
| **Free (Explore)** | Valuation pillar only + composite score + market overview + news | "See why a high valuation score can still be a bad investment if the profitability score disagrees" |
| **Plus (Inform, €10)** | All 5 pillars + 6-factor quant + earnings calendar + peer comparison | Blurred DCF with visible headline — "Implied upside: 34% at base case assumptions. See the model inputs and change them." |
| **Pro (€30)** | Full DCF + factor tilt screens + portfolio-level analytics + PDF export + AI chat | PDF report + AI portfolio Q&A |

**Upgrade trigger events:**
- User adds 3rd stock to watchlist → "See how these three interact at portfolio level"
- Major earnings 7 days away for tracked stock → "See historical beat rate and consensus vs Atlas score divergence"
- Tracked stock moves >5% in a day → "The fundamentals haven't changed. Here's what the score says."
- 3 free sessions within one week → high-intent behavioural trigger

### 5.7 First 90 Days Playbook

**Days 1–30 (seed before launch):**
- Publish 4 cornerstone SEO articles (these work while you sleep)
- Create Reddit accounts; begin daily contributions — no Atlas mention yet
- Build waitlist landing page: one sentence, email capture. Target: 200 emails
- Identify 20 TradingView creators; send free Pro access outreach

**Days 31–60 (launch):**
- Send waitlist email; give every subscriber 30 days free Plus (no card required)
- Reddit launch post: long, genuine, zero marketing language
- Product Hunt submission with 5–10 users seeded for genuine reviews
- Publish category manifesto: "Why investment analysis tools are failing serious retail investors"

**Days 60–90 (retention and first upgrade cohort):**
- Monitor users returning 3+ times/week → conversion targets
- Run upgrade email sequence: Day 1 (what full breakdown reveals) · Day 7 (earnings coming for tracked stock) · Day 21 (30-day trial ending)
- **Target: 1,000 registered users, 40 paying (€400–1,200 MRR base)**

### 5.8 Messaging by Segment

| | Sofia (Retail) | Marco (Semi-Pro) | Segment C (Professional) |
|---|---|---|---|
| Emotional driver | Confidence + comprehension | Edge + process discipline | Client credibility + time efficiency |
| Language style | Warm, educational, plain | Peer-to-peer, technical-respecting | Professional, efficiency-first |
| Lead with | Human outcome | Workflow gap | Output quality |
| Avoid | Jargon without explanation | Explaining basic concepts | "Easy" or "simple" |
| Example copy | "You did the research. Now see what the numbers say." | "You run TradingView for the setup. Run Atlas for the fundamentals behind it." | "The DCF your clients can read. The methodology your compliance team can approve." |

---

## 6. Product Strategy & Roadmap

*Source: CPO advisor*

### 6.1 North Star Metric

**WAAU — Weekly Active Analysing Users:** unique users who engage with at least one analytical output (pillar score, quant factor, AI analysis, calendar item) in a given week.

- Target at Month 12: **40% of registered users qualify as WAAU**
- Below 25%: acquisition-retention mismatch — pulling in curious users who don't find enough to do
- Every roadmap item evaluated: *"Does this increase the probability a user runs analysis this week?"*

Do not use: MAU (too loose), total sessions (counts price-check behaviour any free app replicates), revenue (lagging indicator).

### 6.2 PMF at 100 Users — Three Signals Must Converge

| Signal | Threshold | When to Measure |
|---|---|---|
| Sean Ellis "very disappointed" | ≥40% | After session 3+, not at signup |
| Week-4 cohort retention | ≥35% | Track per acquisition source and tier |
| Organic/word-of-mouth share of new users | >30% | From "how did you hear about us" survey |

**Most valuable survey question:** *"What did you use before Atlas Markets for this job?"*
- Answer "nothing / Yahoo Finance" → moat is education and depth
- Answer "Stockopedia / Bloomberg at work" → moat is price and access

### 6.3 Feature Prioritisation (RICE — Next 6 Months)

| Feature | Priority | Tier | Rationale |
|---|---|---|---|
| **Price alerts + push notifications** | P0 · Months 1–2 | All | Highest confidence, lowest effort; each alert = future re-engagement event scheduled |
| **AI Chat Q&A** | P0 · Months 2–3 | All | Infrastructure exists (Claude + FMP tools); transforms static report → interactive analyst |
| **Peer comparison / sector benchmarking** | P1 · Months 3–4 | Inform+ | Makes pillar scores actionable: "72/100 vs sector avg 58/100" |
| **Portfolio tracking (CSV import)** | P1 · Months 4–6 | Inform+ | 80% solution; unlocks portfolio-level pillar aggregation |
| **PDF report export** | P1 · Months 4–6 | Pro | Every PDF exported is a co-marketing event; enables RIA use case |
| **Custom screener** | P2 | Pro | High impact but complex; wait for 50+ Pro users to validate |
| **Earnings model / consensus tracking** | P2 | Pro | Table stakes for professional tier; requires new data work |
| **Mobile app (React Native)** | P2 · Month 4–6 (MVP) | All | Critical for alerts delivery; build notification layer first |

**Hard defers:**
- Social / watchlist sharing (40% confidence, no PMF signal)
- Options flow (audience not confirmed)
- Open Banking integration (compliance overhead unjustified at current scale)

### 6.4 Mobile Strategy

**Web-first, mobile-accelerated at Month 4.**

Core use case (multi-pillar analysis before a decision) is a considered, seated behaviour — not a commute behaviour. Build full mobile when week-4 web retention exceeds 30%.

**Mobile MVP scope (React Native, Months 4–6):**
- Watchlist with live prices + pillar score badges
- Push notification delivery for price alerts (the forcing function)
- AI Chat text interface
- Asset Analysis read-only summary (pillars + top 3 quant factors + AI prose)
- Earnings calendar with push reminders

**Not in mobile MVP:** custom screener · portfolio tracking · PDF export · full quant parameter editing

### 6.5 AI Deepening — Ranked by Retention Impact

1. **Portfolio Q&A with persistent holdings context** — "Which of my positions has the highest valuation risk right now?" Creates ongoing relationship between user and product; users with holdings in the system have high switching cost
2. **Earnings call summarisation** — management tone, guidance delta vs consensus, analyst Q&A themes; quarterly forcing function
3. **Alert summarisation ("why" notification)** — price alert fires + AI identifies driver → re-engagement loop back into app
4. **Weekly portfolio digest** — Sunday AI-generated summary of watchlist movements + upcoming catalysts; personalised Morning Brew
5. **Earnings model Q&A vs consensus** — "how does this quarter compare to what the Street expected?" (Pro tier)

**Never build:** AI-generated buy/sell recommendations with price targets — regulatory minefield + trust-erosion when wrong + competes with user's own judgment (which is the job they hired Atlas to improve)

### 6.6 Data Moat — Start Building Now

**Layer 1: Daily pillar score time series.** Store every score computed, permanently, from day one. This becomes: backtesting input · Series A data room asset · differentiator no third-party vendor sells. Cost: minimal. Regret of not starting: very high.

**Layer 2: Aggregate watchlist sentiment.** At 10k users, "Atlas Markets Watchlist Sentiment" index (which assets are being added before earnings) becomes publishable — generates PR and attracts new users.

**Layer 3: User screening logic.** Anonymised Pro custom screeners reveal how sophisticated investors combine factors → feeds back into default quant model weights. Pro users improve the product for Inform users → flywheel.

### 6.7 Pro Tier Completeness Gaps (Must Close to Be Credible to RIAs)

1. **AI audit trail** — show which FMP endpoints were called, with what data, at what timestamp. Prose without provenance is not defensible to compliance.
2. **Portfolio-level pillar aggregation** — weighted average exposure to each of 5 pillars + 6 factors across a 25–50 position portfolio
3. **Structured PDF export** — cover page · 5-pillar scorecard · quant breakdown · AI summary · data sources · disclaimer · Atlas branding
4. **Earnings consensus + revision tracking** — analyst estimate revisions over time (direction and magnitude matter more than the number itself)
5. **Coverage breadth SLA** — publish which assets are covered; commit to "pillar scores updated within 24h of 10-Q filing"

### 6.8 Retention Mechanics

| Mechanic | Status | Impact |
|---|---|---|
| Earnings calendar | Exists | High — external event creates forcing function |
| Price alerts | To build | Very high — each alert = future re-engagement scheduled |
| Weekly digest email | To build | High — personalised Sunday summary = reason to stay subscribed |
| AI "why" notification | To build | High — transforms commodity alert into proprietary insight |
| Research annotations / notes | To build | Very high switching cost — user builds a personal research DB inside Atlas |
| Streak mechanics (analysis habit) | Optional | Moderate — for Explore/Inform only; condescending for Pro |

**Highest-retention mechanic not yet built:** user annotations — notes on each position ("bought at €142, thesis is margin expansion in H2") surfaced in AI chat context. The switching cost of leaving becomes the loss of that intellectual record.

---

## 7. Unit Economics & Financial Model

*Source: CFO advisor*

### 7.1 COGS Per User (Variable)

| Tier | Price | AI analyses/mo (cap) | AI COGS | Stripe fee | Net contribution | Margin |
|---|---|---|---|---|---|---|
| **Free** | €0 | 5 | €0.06 | €0 | **−€0.06** | — |
| **Plus** | €10 | 60 | €0.72 | €0.59 | **€8.69** | **86.9%** |
| **Pro** | €30 | 250 | €3.00 | €1.17 | **€25.83** | **86.1%** |

*Assumptions: Anthropic blended €0.012/analysis; Stripe 2.9% + €0.30/transaction*

**⚠️ Usage cap is load-bearing.** A Pro user at 800 analyses/mo costs €9.60 in AI alone (32% of revenue). At 2,000/mo they cost €24 — leaving €6 contribution. **Cap AI calls by tier, cache aggressively, instrument from day one.**

### 7.2 Gross Margin at Scale (700 Plus + 300 Pro + 9,000 Free)

| Item | Monthly |
|---|---|
| Revenue | €16,000 |
| AI COGS | €1,404 |
| Stripe fees | €764 |
| Infrastructure (FMP + Vercel + DB + Redis) | €160 |
| Free-user AI subsidy (9,000 × €0.06) | €540 |
| **Total COGS** | **€2,868** |
| **Gross margin** | **82.1%** |

### 7.3 Revenue Projections (18 Months)

| Scenario | Month 6 MRR | Month 12 MRR | Month 18 MRR |
|---|---|---|---|
| **Conservative** (2% free→paid) | €240 | €900 | €2,400 |
| **Base** (3.5% free→paid) | €795 | €3,150 | €9,450 |
| **Optimistic** (5% free→paid) | €2,250 | €9,000 | €26,250 |

**Self-sustaining MRR (founder survival):** €5,000/mo (~250 paying customers). Base case hits this at Month 12–14 — dangerously close to the edge. Cut scope (mobile app, US expansion) until €5k MRR is achieved.

### 7.4 CAC Analysis

| Tier | LTV | Max CAC (LTV:CAC = 3:1) | Paid acquisition CAC | Verdict |
|---|---|---|---|---|
| **Plus** | ~€104 (12-mo at 7%/mo churn) | **€35** | €40–150 | ❌ Paid acquisition is negative-margin for Plus |
| **Pro** | ~€465 (18-mo at 4%/mo churn) | **€155** | €40–150 | ✅ Paid retargeting viable for Pro |

**Implication:** Content/SEO/community CAC (€5–25 blended, once compounding) is the only viable engine for Plus acquisition. **Do not buy Plus users on paid channels.** Reserve paid for Pro retargeting only after organic proves the message.

### 7.5 Pricing Adjustments Recommended

1. **Raise Pro to €35** (currently priced below Koyfin/Finchat at €30 — there is room)
2. **Add a €18 mid-tier** to bridge the 3× jump from Plus to Pro
3. **Free tier cap:** 5 AI analyses/month maximum (not 10) — current free model subsidises too much

### 7.6 Variable Cost Risk — Credit System Architecture

```
Before launch, implement:
  Redis token bucket per user per tier (reset daily)
  Hard daily analysis cap enforced server-side (not client-side)
  "Buy more analyses" overflow at cost-plus markup (e.g., €0.05/extra = 4× markup)
  24h Redis cache for identical ticker+tier analysis (cuts AI COGS 40-60%)
  Weekly COGS-per-user monitoring → alert if any cohort crosses 25% of revenue

Model tiering:
  Free/Explore:  claude-haiku (fastest, cheapest)
  Plus/Inform:   claude-haiku with larger context
  Pro:           claude-sonnet-4-6 (full quality)
```

### 7.7 Fundraising Path

**Do not raise yet.** Pre-revenue, no metrics, solo founder — EU/US fintech seed requires traction.

**Raise when:** €15–25k MRR · 30%→15% MoM growth tapering · NRR >100% · payback <12 months · proof content CAC scales

**Target:** Pre-seed/seed at €1.5–4M post-money

**Investor story:** "AI-native investment research at consumer price point. X% MoM, sub-€25 CAC via content, 80%+ gross margin, credit-capped AI COGS, expanding into professional tier with PDF + API moat."

**EU vs US:** Seedcamp/Point Nine/Cherry (EU) are capital-efficiency-focused, friendlier to bootstrapped traction. a16z/YC (US) require faster growth but pay higher multiples. Consider Delaware C-Corp flip before US seed.

### 7.8 Key Financial Risks

| Risk | Severity | Mitigation |
|---|---|---|
| AI COGS runaway (uncapped power users) | **High** | Credit/quota system before launch |
| Data provider price hikes (FMP, Anthropic) | **High** | Multi-provider abstraction layer; annual contracts |
| Freemium subsidy at scale (50k free users = €3k/mo bleed) | **Medium** | Hard cap free tier at 5 analyses/month |
| FX exposure (EUR pricing, USD API costs) | **Medium** | Bill US users in USD; hold USD account |
| Consumer churn (5–8%/mo) | **High** | Weekly digest + alerts build retention habit |

---

## 8. Regulatory & Compliance Framework

*Source: Compliance Officer agent*

### 8.1 The Publisher's Exclusion — The One Rule That Cannot Break

**In the EU (MiFID II):** Content must be **impersonal** — addressed to subscribers as a class, never tailored to an individual's circumstances, portfolio, risk tolerance, or financial situation. Not presented as suitable for any specific person.

**In the US (Investment Advisers Act — Lowe v. SEC, 1985):** The "bona fide publisher" exclusion requires: genuinely impersonal, regular-circulation publication; no one-on-one advice; no personalised recommendations; not timed for specific subscribers in a way that mimics personal advice.

**What kills the exclusion immediately:**
- "Based on your watchlist, you should buy X"
- Any output keyed to an individual user's holdings, goals, or suitability questionnaire
- "Buy/sell now," "we recommend you," "suitable for you," "you should"
- Guaranteed or expected returns
- One-on-one consultation features

**This is a permanent product policy.** It must be enforced at the roadmap level. Every "personalisation" feature must be reviewed against this bright line before shipping. **Outside counsel memo required** before launch to confirm the publisher's exclusion holds for your specific content and features.

### 8.2 GDPR — Binding Now (Highest Near-Term Risk)

GDPR applies extraterritorially (Art. 3(2)) — Cameroon location is irrelevant for EU users. Cameroon has **no adequacy decision** → Standard Contractual Clauses + Transfer Impact Assessment required for every data processor.

**Lawful bases:**
- Art. 6(1)(b) contract: account/subscription processing (email, password hash, tier, watchlist)
- Art. 6(1)(f) legitimate interest: security/fraud
- Art. 6(1)(a) consent: marketing emails and non-essential cookies/analytics

**Mandatory before first EU user:**
- Privacy policy including EU representative identity (Art. 27 — **mandatory, non-optional**)
- Cookie CMP banner with prior opt-in for non-essential cookies
- Data subject rights workflow: access/rectification/erasure/portability/restriction (1-month SLA)
- Documented retention policy
- DPAs + SCCs for Stripe, Vercel, Anthropic
- **Art. 27 EU representative appointed** — you are a non-EU controller with EU users; this is legally required

### 8.3 EU AI Act — Art. 50 Transparency (Live Now)

Using Claude for financial analysis = **limited-risk** (not Annex III high-risk — you are not doing creditworthiness scoring or insurance pricing). Only obligation: **Art. 50 transparency disclosure** on every AI-generated output.

Required label on every Atlas AI analysis: *"This analysis is generated with AI assistance and may contain errors. It is for educational purposes only and does not constitute investment advice."*

This must be co-located with the output — not in the footer, not in the ToS. Proximate to the claim.

### 8.4 Consumer Protection Disclaimers (Required, Not Optional)

Every screen showing analysis must include:
```
Standing disclaimer: "For educational and informational purposes only.
Not investment advice, not a recommendation, not an offer or solicitation.
Atlas Markets is not a broker, investment adviser, or custodian."

Past-performance warning (wherever historical data appears):
"Past performance is not a reliable indicator of future results."

Risk warning:
"Investing involves risk, including possible loss of principal."

AI disclosure (co-located with AI output):
"This analysis is AI-generated. Verify all data independently before making decisions."
```

### 8.5 Data Provider Licences — Shutdown Risk

| Provider | Key Restrictions to Verify |
|---|---|
| **FMP** | Redistribution/resale restrictions; attribution required; per-seat vs per-app pricing |
| **Polygon.io** | Real-time data requires exchange agreements; redistribution to subscribers requires Business/Enterprise tier |
| **CoinGecko** | Free tier requires attribution + backlink; commercial redistribution needs paid plan |
| **EODHD** | Check redistribution rights for subscriber display; caching and storage limits |

**Confirm in writing before go-live:** (a) redistribution/display rights to paying subscribers, (b) attribution obligations, (c) caching/storage limits, (d) real-time vs delayed entitlement, (e) whether three-tier commercial model is permitted. Many "free" tiers forbid the exact commercial display you are building.

### 8.6 AML/KYC — Out of Scope (Unless Triggers Appear)

No AML/KYC obligation arises from a SaaS subscription. Atlas holds no client funds and executes no trades. Stripe is the obliged entity for payments.

**Triggers that would change this** (avoid): holding/transmitting client money · facilitating trades · crypto custody/exchange · acting as payment intermediary.

### 8.7 Corporate Structure

| Option | Best For | Timeline |
|---|---|---|
| **Estonia OÜ (e-Residency)** | Solo founder, EU establishment, GDPR simplification, fastest/cheapest | Launch |
| **Ireland Ltd** | VC fundraising, English common law, stronger EU jurisdiction | Post-seed |
| **Delaware C-Corp** | US institutional investors, YC/a16z, US market | Pre-US fundraise |

**Recommended:** Estonia OÜ now (1–2 weeks via e-Residency) for EU GDPR compliance and data provider contracting. Flip to Irish holding + Delaware C-Corp only when US investment is in sight.

### 8.8 Compliance Roadmap

**Before first paying user:**
- [ ] Disclaimer architecture live on every screen + AI-generated label
- [ ] Privacy policy + cookie CMP published
- [ ] Art. 27 EU representative appointed
- [ ] DPAs + SCCs for Stripe, Vercel, Anthropic signed
- [ ] Data provider licences confirmed in writing
- [ ] Publisher's exclusion outside counsel memo (EU + US)

**Before 1,000 users:**
- [ ] Data subject rights workflow operational (1-month SLA)
- [ ] Documented retention policy + deletion automation
- [ ] Art. 30 records of processing documented
- [ ] Breach response plan (72h notification) + pre-written customer email template
- [ ] AI output impersonality confirmed as features grow

**Before €100k ARR:**
- [ ] Corporate structure decision executed (Estonia OÜ at minimum)
- [ ] Annual policy review + evidence pool
- [ ] SOC 2 Type 1 prep — only if enterprise sales demand it
- [ ] Counsel re-review before shipping any personalisation/signals features

---

## 9. Priority Action Plan

*Synthesis across all 7 research domains — ordered by risk × time-sensitivity*

### Pre-Launch (Before First Paying User)

| # | Action | Domain | Owner | Notes |
|---|---|---|---|---|
| 1 | Ship per-tier Redis rate limiting + hard monthly AI spend cap | Security + CFO | Engineering | Covers 60% of financial ALE risk |
| 2 | Move all finance API calls server-side; scan git history with `gitleaks`; rotate any committed keys | Security | Engineering | P0 — keys in browser = immediate compromise |
| 3 | Implement Stripe.js + webhook signature verification | Security + Compliance | Engineering | Keeps PCI scope at SAQ A |
| 4 | Add managed auth (Clerk/Supabase) with HttpOnly cookies + row-level ownership on all tables | Security | Engineering | Kills IDOR + credential stuffing surface |
| 5 | Publish disclaimer architecture on every screen + AI-generated label | Compliance | Product | MiFID II + AI Act + FTC — one build, satisfies 4 frameworks |
| 6 | Publish privacy policy + appoint Art. 27 EU representative + cookie CMP | Compliance | Legal | Non-optional for EU users |
| 7 | Sign DPAs + SCCs for Stripe, Vercel, Anthropic | Compliance | Legal | Cameroon → EU = third-country transfer |
| 8 | Confirm FMP/Polygon/CoinGecko display rights in writing | Compliance | Legal | Licence breach = shutdown risk |
| 9 | Start storing daily pillar scores in time series from day one | Product (data moat) | Engineering | Near-zero cost; very high regret if delayed |
| 10 | Set Vercel security headers (`CSP`, `HSTS`, `X-Frame-Options`) | Security | Engineering | 1-hour task, high impact |

### Month 1–2 (Foundation)

| # | Action | Domain |
|---|---|---|
| 11 | Build 4 cornerstone SEO articles using Atlas analysis as worked example | CMO |
| 12 | Create Reddit accounts; begin daily contributions (no Atlas mention yet) | CMO |
| 13 | Build waitlist landing page: "Know why you own it" + email capture | CMO |
| 14 | Add Piotroski F-score and Beneish M-score to scoring engine | Analysis/LitReview |
| 15 | Build price alerts with Redis + email delivery | CPO |
| 16 | Add 24h Redis cache for identical ticker analyses (cuts AI COGS 40–60%) | Engineering/CFO |
| 17 | Obtain publisher's exclusion outside counsel memo (EU + US) | Compliance |
| 18 | Raise Pro tier to €35; add €18 mid-tier | CFO |

### Month 2–4 (Growth Foundation)

| # | Action | Domain |
|---|---|---|
| 19 | Launch: waitlist email → Reddit post → Product Hunt → category manifesto | CMO |
| 20 | Ship AI Chat Q&A (reuses existing Claude + FMP tool infrastructure) | CPO |
| 21 | Build peer comparison / sector benchmarking for pillar scores | CPO |
| 22 | Add login rate limiting + HaveIBeenPwned check at signup | Security |
| 23 | Add TOTP MFA (optional all, nudged for Pro) | Security |
| 24 | Build delete-account + export-my-data GDPR endpoints | Compliance |
| 25 | Begin YouTube channel (1 video/week, ticker analysis format) | CMO |

### Month 4–6 (Monetisation)

| # | Action | Domain |
|---|---|---|
| 26 | Portfolio tracking via CSV import → portfolio-level pillar aggregation | CPO |
| 27 | PDF report export for Pro (structured, with AI audit trail) | CPO |
| 28 | React Native mobile MVP (watchlist + push alerts + AI chat + read-only analysis) | CPO |
| 29 | Earnings consensus + revision tracking integration | CPO |
| 30 | Begin LinkedIn content (1 post/week) targeting Segment C (RIAs/family offices) | CMO |
| 31 | Incorporate Estonia OÜ via e-Residency | Compliance |

### Month 6–12 (Scale)

| # | Action | Domain |
|---|---|---|
| 32 | TradingView creator partnership outreach (10–20 creators, free Pro access) | CMO |
| 33 | Weekly AI portfolio digest (Sunday email — personalised per watchlist) | CPO |
| 34 | Alert summarisation — "why" notification with AI-identified driver | CPO |
| 35 | Publish "Atlas Markets Watchlist Sentiment" index (at 10k users) | CMO/Product |
| 36 | Custom screener builder for Pro tier | CPO |
| 37 | Begin SOC 2 Type 1 prep if enterprise sales emerge | Compliance |
| 38 | Fundraise if: €15–25k MRR + 15%+ MoM + NRR >100% | CFO |

---

## Appendix: Academic Foundation

### Core Papers to Build From

| Paper | Relevance | Implement As |
|---|---|---|
| Piotroski (2000) F-score | Financial Health pillar | 9 binary signals from statements |
| Altman (1968) Z-score | Distress risk overlay | Warning label when Z < 1.81 |
| Beneish (1999) M-score | Earnings manipulation gate | Red-flag badge on analysis screen |
| Sloan (1996) Accruals | Earnings quality signal | Component of Cash Generation pillar |
| Fama-French (2015) 5-factor | Quant factor framework | Value · Quality · Size factors |
| Novy-Marx (2013) | Gross profitability factor | Quality factor in quant model |
| Asness "Quality Minus Junk" | Quality factor validation | QMJ exposure in quant model |
| Loughran-McDonald (2011) | Financial sentiment NLP | Tone signals from 10-K/earnings call |
| Lusardi-Mitchell (2014) | Retail comprehension design | Progressive disclosure justification |
| Hou-Xue-Zhang (2020) | Factor replication failure | Which NOT to build (>200 factors fail) |

### Verification Search Strings

```
Factor models:  ("Fama-French" OR "five-factor") AND ("out-of-sample" OR replication)
Fundamental:    ("F-score" OR Piotroski) AND ("value investing" OR "book-to-market")
Distress:       ("Z-score" OR Altman) AND "financial distress" AND prediction
Manipulation:   ("M-score" OR Beneish) AND "earnings manipulation" AND detection
LLM finance:    (LLM OR "large language model") AND "financial statement" AND prediction
Retail UX:      "financial literacy" AND (disclosure OR comprehension) AND "retail investor"
```

---

*Document generated from 7 parallel specialist agents. All findings are for internal strategic planning. Nothing herein constitutes investment advice, legal advice, or regulatory guidance — consult qualified counsel for legal and compliance decisions.*
