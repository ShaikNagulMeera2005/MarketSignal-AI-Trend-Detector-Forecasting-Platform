# MarketSignal AI – Real-Time Emerging Trend Detector & Autonomous Agent

[![Version](https://img.shields.io/badge/version-2.0.0-red.svg)](https://github.com)
[![Node](https://img.shields.io/badge/Node.js-20.x-green.svg)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18.x-cyan.svg)](https://reactjs.org)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-3.4-38bdf8.svg)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/license-MIT-purple.svg)](LICENSE)

**MarketSignal AI** is a real-time market intelligence and trend detection platform powered by **live web feeds** (Hacker News API, Google News RSS, TechCrunch/VentureBeat RSS, GitHub Search API, Cheerio scraping, and optional Firecrawl v1), **Memento historical memory with linear-regression forecasting**, **Google Gemini / OpenAI** (with a real statistical NLP fallback), and an **Autonomous Multi-Tool AI Market Agent**.

It continuously collects live industry signals, tracks how topics evolve over time instead of guessing from a single snapshot, monitors competitor webpage changes via real text diffs, fires watchlist alerts/webhooks, and generates executive reports.

---

## How This Project Works

At a high level, MarketSignal AI turns raw live web activity into tracked market trends and automated actions:

```mermaid
flowchart TD
    A["Live Web Sources<br/>(HN API, Google News RSS, TechCrunch/VB RSS, GitHub API, Competitor URLs)"] --> B["Ingestion Layer<br/>(firecrawlService.js: Firecrawl v1 / RSS / API / Cheerio)"]
    B --> C["Cleaning & Structuring<br/>(Deduplicated Articles, Timestamps, Content Hashes)"]
    C --> D["Intelligence Engine<br/>(llmService.js: Gemini / OpenAI / Statistical NLP)"]
    D --> E["Extracted Signals, Entities, Sentiment & Candidate Topics"]
    E --> F["Memento Historical Memory<br/>(mementoService.js: Compare vs Past Observations)"]
    F --> G["Velocity Classification & Forecasting<br/>(NEW | STRENGTHENING | STABLE | DECLINING | FADING + 7/14/30d Projection)"]
    G --> H["MongoDB / Persistent Store<br/>(Trends, Signals, Competitors, ScanRuns, Reports)"]
    H --> I["Alerts & Webhooks<br/>(alertService.js: Slack / Discord / Custom Webhook)"]
    H --> J["React Dashboard & SSE Streams<br/>(Live Logs, Charts, Explorer, Reports)"]
    H <--> K["Autonomous AI Agent<br/>(agentService.js: ReAct Tool Loop & Copilot Chat)"]
    B <--> K
```

### 1. Real-Time Signal Ingestion (`firecrawlService.js`)
- Pulls live articles and updates from:
  - **Hacker News Algolia API** (real-time stories, points, comments, timestamps)
  - **Google News RSS Search** (global news coverage for any keyword or competitor)
  - **RSS / Atom XML Feeds** (TechCrunch AI, VentureBeat AI, or any custom feed)
  - **GitHub Search API** (recently updated open-source repositories, stars, forks)
  - **Firecrawl API v1** (`/scrape`, `/crawl`, `/search`) when `FIRECRAWL_API_KEY` is provided, or **Cheerio HTML scraping** otherwise
- If a website blocks direct scraping (e.g., 403/bot protection), it automatically falls back to real live **Google News + Hacker News** searches for that domain/brand rather than generating fake data.

### 2. Signal Extraction & Analysis (`llmService.js`)
- Cleans and deduplicates incoming stories while preserving real publication dates and source URLs.
- Routes content through **Google Gemini** (`gemini-3.5-flash-lite` by default, with active fallbacks) or **OpenAI** (`gpt-4o-mini` / `gpt-4o`).
- If no LLM key is configured, runs a built-in **statistical NLP engine** (n-gram/bigram phrase extraction, named-entity detection, noise/stopword filtering, and lexicon sentiment scoring) grounded strictly in the fetched articles.

### 3. Memento Historical Memory & Forecasting (`mementoService.js`)
- Every topic observation (mentions, score, timestamp, sources) is saved to **Memento** (`MongoDB` + `memento_memory.json` backup).
- On subsequent scans, new mentions are compared to the previous baseline to classify trajectory objectively:
  - **`NEW`**: First observation (baseline established; never fabricates growth from one point)
  - **`STRENGTHENING`**: Mention velocity surged (`>= +25%`)
  - **`STABLE`**: Steady velocity (`-15%` to `+25%`)
  - **`DECLINING`**: Interest softened (`-50%` to `-15%`)
  - **`FADING`**: Sharp citation drop (`<= -50%`)
- Computes **7-day, 14-day, and 30-day projections** using linear regression over historical observation timestamps (explicitly labeling single-point baselines).

### 4. The 10-Step Live Discovery Pipeline (`trendPipeline.js`)
When you start a scan (manually, via **Quick Live Scan**, or via the **Automated Scheduler**), it executes 10 steps and streams logs in real time over **Server-Sent Events (SSE)**:
1. Validate target URLs and keyword focus.
2. Crawl target URLs plus live global news/HN/GitHub search.
3. Structure and normalize article text, URLs, and timestamps.
4. Route the cleaned corpus to the configured LLM / NLP engine.
5. Extract market signals, entities, keywords, sentiment, and topic clusters.
6. Query Memento historical baselines for each candidate topic.
7. Calculate velocity deltas and trend direction.
8. Synthesize evidence-backed summaries, opportunities, and risks.
9. Persist deduplicated signals, trends, sources, scan logs, and evaluate watchlist alerts.
10. Broadcast completion to the dashboard and save the run to **Scan History**.

### 5. Autonomous AI Market Agent (`agentService.js`)
Accessible from **AI Market Agent** (`/agent`), the agent operates in two modes with real-time SSE step traces:
- **Autonomous Goal Mode**: Give a high-level goal (e.g., *"Investigate live AI agents on HN & GitHub and save a briefing"*), and it plans and executes real tools step-by-step.
- **Analyst Copilot Chat**: Ask follow-up questions or trigger actions inside a persisted conversation thread.

Tools available to the agent:
`search_live_news`, `search_github_trends`, `scrape_url`, `query_stored_trends`, `inspect_memento`, `run_discovery_scan`, `scan_competitor`, `create_alert_rule`, and `save_executive_report`.

When a Gemini or OpenAI key is configured, the LLM drives a **ReAct tool-calling loop** (`Thought → Tool Call → Live Observation → Synthesis`). Without an LLM key, a deterministic tool orchestrator still executes the real live tools and synthesizes a citation-backed answer.

### 6. Competitor Diffing, Automation & Alerts
- **Competitor Intelligence** crawls each competitor's `websiteUrl` and `productPages`, fetches live news coverage, and runs a **line-level webpage snapshot diff** (`computePageDiff`) to detect added/removed content over time.
- **Automated Background Scheduler** (`schedulerService.js`) runs configurable sweeps (`15m`, `30m`, `1h`, `6h`, `24h`) across active sources and competitors.
- **Watchlist Alerts** (`alertService.js`) evaluate `keyword_spike`, `trend_status`, `score_threshold`, and `competitor_activity` rules, populate the **header Notification Bell**, and optionally deliver **Slack/Discord/custom webhooks**.

---

## Key Features

| Module | Route | What It Does |
|---|---|---|
| **Executive Live Dashboard** | `/` | Real-time KPI cards, intraday/multi-cycle Growth Area chart, Velocity Status chart, Category Donut chart, Top Trends leaderboard, and Recent Signals table. |
| **AI Market Agent** | `/agent` | Autonomous multi-step ReAct agent & interactive Copilot chat with live SSE tool trace, persisted sessions, one-click missions, and cited links. |
| **Discover Trends** | `/discover` | 10-step live pipeline with SSE log streaming, optional global HN/Google News/GitHub search, custom URLs, and persisted Scan History. |
| **Trend Explorer** | `/explorer` | Filter/sort trends, select **2–4 trends to compare** on an overlaid trajectory chart, inspect **7d/14d/30d forecasts**, add **team annotations/notes**, and export **CSV**. |
| **Signals Explorer** | `/signals` | Full-text search across signals by keyword, entity, sentiment, category, and date range, with sentiment counts and **CSV export**. |
| **Competitor Intel** | `/competitors` | Monitors competitor sites + `productPages` + live news, showing snapshot diffs, activity timeline, and impact badges. |
| **Market Insights** | `/insights` | Synthesized view of Top Emerging Trends, Fast-Growing Topics, Consumer Sentiment, Competitor Moves, Opportunities, and Risks. |
| **Alerts & Automation** | `/alerts` | Create/toggle watchlist rules, test Slack/Discord/custom webhooks, browse the live alert feed, and control the automated background scheduler. |
| **Live Sources** | `/sources` | Manage active RSS/API/web feed URLs with enable/disable toggles and full-extraction single-source scans. |
| **AI Reports** | `/reports` | Generate, archive, inspect, and export executive briefings as **Markdown (`.md`)**, **HTML (`.html`)**, or **Print/PDF**. |
| **Settings & RBAC** | `/settings` | System diagnostics, LLM provider/model selector, API key & webhook configuration, live resync, JSON/CSV exports, and **team role management** (`analyst`, `lead_analyst`, `admin`). |

---

## Real-World Uses

- **Startup Founders & Product Managers**: Spot emerging user needs, open-source tooling spikes, and fast-moving product categories early.
- **Competitive Intelligence & Strategy Teams**: Monitor rival product pages, pricing/positioning shifts, launches, and press coverage automatically.
- **Market Analysts & Researchers**: Collect multi-source evidence with clickable citations, track longitudinal mention velocity, and produce executive briefings faster.
- **Investors & Venture Scouting**: Track developer traction (GitHub stars/updates + Hacker News discussions) alongside industry news sentiment.
- **Marketing & Content Teams**: Identify rising topics and industry narratives to guide timely campaigns, thought leadership, and SEO.
- **Academic / Engineering Projects**: Demonstrate an end-to-end full-stack Generative AI + autonomous agent + persistent memory architecture running on live data.

---

## Advantages

- **100% Real-Time, Grounded Data**: Uses live RSS feeds, Hacker News API, Google News RSS, GitHub API, and real webpage scrapes—no fake canned demo data.
- **Longitudinal Memory (Memento)**: Tracks historical observations across sweeps to distinguish genuinely strengthening trends from one-off headlines.
- **Low Barrier to Entry (Flexible Keys)**: Works with **0 keys** (live public feeds + statistical NLP), **1 LLM key** (Gemini *or* OpenAI for full generative synthesis and ReAct agent reasoning), or all 3 keys (+ Firecrawl for JS-heavy sites).
- **Working Autonomous Agent**: Executes real tool calls (searching, scraping, scanning, alerting, reporting) with transparent live SSE traces and cited sources.
- **End-to-End Unified Stack**: Single Express server serves both the REST/SSE API and the compiled React SPA, supporting MongoDB (recommended) or an embedded JSON fallback store.
- **Production Security Controls**: `.gitignore`/`.dockerignore` secret hygiene, JWT authentication + RBAC on admin endpoints, `protectInProd` guards on mutating/LLM routes, `ALLOWED_ORIGIN` CORS configuration, and disabled passwordless guest login in production.
- **Automated Monitoring & Exports**: Background scheduler, webhook alerts, team trend annotations, and `.md` / `.html` / `.csv` / `.json` / Print-PDF exports.

---

## Disadvantages & Limitations

- **External Feed & Site Restrictions**: Some sites block standard HTTP scrapers (Cloudflare, paywalls, or client-side JS rendering). Without a paid `FIRECRAWL_API_KEY`, those pages fall back to public news/HN coverage rather than direct DOM extraction.
- **API Costs & Rate Limits**: Live LLM reasoning (Gemini/OpenAI), Firecrawl credits, GitHub unauthenticated search rate limits, and frequent scheduled sweeps can hit quotas or incur usage fees at high volume.
- **Statistical NLP vs. LLM Quality**: When running without a Gemini/OpenAI key, topic clustering and sentiment rely on statistical n-grams/lexicons, which can occasionally surface less polished topic names or miss nuance/sarcasm compared to an LLM.
- **Simple Forecasting Model**: 7/14/30-day projections use linear regression over collected observation points—useful for directional momentum, not causal or macroeconomic forecasting (and low-confidence with `< 4` observations).
- **Single-Instance Real-Time State**: SSE event emitters (`EventEmitter`) and active scan maps are stored in process memory; horizontally scaling to multiple replicas would require a shared broker (e.g., Redis Pub/Sub).
- **Long-Running Host Required**: Because of `SchedulerService` timers and persistent SSE streams, pure serverless platforms (e.g., Vercel Functions) are not suitable for the backend; an always-on container host (Render, Railway, Fly.io, VPS) is required.
- **Free-Tier Sleep**: Free hosting plans that sleep when idle pause the automated scheduler until traffic wakes the server back up.
- **Ephemeral Filesystem Caveat**: Local JSON backups (`memento_memory.json`, `runtime_config.json`) reset on container redeploys; production deployments should rely on **MongoDB Atlas** and host environment variables.

---

## API Keys: How Many Do You Need?

You do **not** need all 3 keys:

| Variable | Required? | Purpose |
|---|---|---|
| `GEMINI_API_KEY` *or* `OPENAI_API_KEY` | **Just 1 recommended** | Enables generative LLM extraction, synthesis, competitor diff analysis, reports, and the ReAct AI Agent. New Google AI Studio keys use the `AQ.…` prefix and work with `gemini-3.5-flash-lite` (default). |
| `FIRECRAWL_API_KEY` | **Optional** | Enables Firecrawl v1 (`/scrape`, `/crawl`, `/search`) for JS-rendered or bot-protected pages. |

---

## Local Quick Start

### 1. Install Dependencies & Configure Env
```bash
cd server && npm install
cp .env.example .env   # Fill in GEMINI_API_KEY (or OPENAI_API_KEY) and MONGODB_URI
cd ../client && npm install
```

### 2. Run in Unified Mode (Recommended)
```bash
cd client && npm run build
cd ../server && npm start
```
Open **http://localhost:5000** (API health check: **http://localhost:5000/api/health**).

> In local development (`NODE_ENV=development`), a default Lead Analyst account (`analyst@marketsignal.ai` / `Analyst2026!`) is created automatically if no users exist, and quick workspace sign-in is available on `/login`.

### 3. Run in Development Mode (Hot Reload)
```bash
# Terminal 1: Backend API (port 5000)
cd server && npm run dev

# Terminal 2: Vite Frontend (port 3000, proxies /api to 5000)
cd client && npm run dev
```

### 4. Run Integration Tests
```bash
cd server
node tests/discovery.test.js
node tests/server.test.js
node tests/features.test.js
```

---

## Deploying Online (Production)

Because MarketSignal AI uses a background scheduler and live SSE streams, deploy it as a **single long-running web service** paired with **MongoDB Atlas**.

### Option A: Render (Blueprint included via [render.yaml](render.yaml))
1. Push the repository to GitHub (`.gitignore` already excludes `server/.env`, `node_modules/`, `client/dist/`, and runtime JSON files).
2. Create a free **MongoDB Atlas** cluster and copy the `MONGODB_URI` connection string.
3. In Render, choose **New → Blueprint** (or **Web Service**) and connect your repository.
4. Set these environment variables in Render:
   - `NODE_ENV=production`
   - `ALLOW_GUEST_LOGIN=false`
   - `MONGODB_URI=<your MongoDB Atlas URI>`
   - `JWT_SECRET=<strong random secret>` *(auto-generated by `render.yaml`)*
   - `GEMINI_API_KEY=<your key>` *(or `OPENAI_API_KEY`)*
   - `ALLOWED_ORIGIN=https://<your-service>.onrender.com`
   - `APP_URL=https://<your-service>.onrender.com`
   - `DEFAULT_ADMIN_EMAIL=<your admin email>`
   - `DEFAULT_ADMIN_PASSWORD=<strong admin password>`
5. Build & Start commands (configured automatically by `render.yaml`):
   - **Build:** `cd server && npm install && cd ../client && npm install && npm run build`
   - **Start:** `cd server && npm start`

### Option B: Railway / Fly.io / VPS with Docker ([Dockerfile](Dockerfile))
```bash
docker build -t marketsignal-ai .
docker run -d -p 5000:5000 \
  -e NODE_ENV=production \
  -e ALLOW_GUEST_LOGIN=false \
  -e MONGODB_URI="mongodb+srv://..." \
  -e JWT_SECRET="replace-with-random-64-hex" \
  -e GEMINI_API_KEY="your-gemini-key" \
  -e ALLOWED_ORIGIN="https://your-domain.com" \
  -e APP_URL="https://your-domain.com" \
  -e DEFAULT_ADMIN_EMAIL="you@domain.com" \
  -e DEFAULT_ADMIN_PASSWORD="strong-password" \
  marketsignal-ai
```

### Production Security Defaults
- `NODE_ENV=production` automatically enforces JWT authentication (`protectInProd`) on all mutating, crawling, scanning, agent, report-generation, alert, and scheduler endpoints.
- `POST /api/auth/guest-login` is **disabled (`403`)** in production unless `ALLOW_GUEST_LOGIN=true` is explicitly set.
- `POST /api/system/keys`, `POST /api/system/live-sync`, `GET /api/auth/users`, and role updates always require `lead_analyst` or `admin` role.
- If you previously pasted an API key into chat or a shared file, **rotate/regenerate it** in Google AI Studio / OpenAI before deploying.

---

## License
MIT License. Built with Node.js, Express, MongoDB, React, Vite, Tailwind CSS, Recharts, Google Gemini / OpenAI, and Firecrawl.
