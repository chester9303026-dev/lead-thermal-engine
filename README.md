# 🔥 Lead Thermal Engine

**🌐 English · [Українська](README.uk.md)**

**Find local businesses that need a design studio — and write each one a targeted opener.**

Lead Thermal Engine is a two-part lead-generation tool for design / advertising / marketing
studios that sell **websites, social-media management, and ads** to local businesses
(salons, spas, clinics, barbershops, gyms, restaurants — any "has a storefront, needs a
better online presence" niche).

It pulls real businesses from Google Maps, scores each by **how much they need you × whether
they can pay**, ranks them hottest-first, and drafts a personalized outreach message for every
single one.

```
Collector (Google Places)  ──▶  leads.csv  ──▶  Import into the app  ──▶  Ranked leads + AI openers
```

![Lead Thermal Engine — local businesses ranked by need × budget, hottest first](docs/screenshot.png)

---

## ✨ Features

- **🌡️ Thermal ranking** — every business gets a 0–100 priority score from two axes:
  - **Need** — no website, dead/missing Instagram, weak visuals.
  - **Fit (budget)** — multiple locations, premium pricing, already buys ads, strong traction (reviews/rating).
- **🤖 AI openers** — a short, human, non-spammy first message tailored to each lead's exact signals (powered by Claude). Falls back to a solid template if no AI key is set.
- **📞 One-click outreach** — phone, **Call**, **WhatsApp**, **Google Maps**, and **Instagram** (real handle auto-detected when available, search otherwise) right in each lead's card.
- **📥 CSV import / export** — import your collected leads, export the ranked list with messages.
- **🌍 Multi-language openers** — English, Español, Українська.
- **🔐 Keys stay server-side** — your Anthropic key never reaches the browser (a tiny local proxy holds it).

---

## 🧩 How it works

1. **`collector.py`** queries the Google Places API (New) for your chosen keywords + cities and
   writes `leads.csv` (name, city, has_website, rating, reviews, phone, a chain-size heuristic).
   Instagram / ad / visual fields are left blank for you to enrich on your short list of top leads.
2. **The React app** imports that CSV, scores and ranks every business, and generates outreach.
   Message generation goes through **`server.js`**, a local proxy that keeps your API key safe.

---

## 📦 Prerequisites

- **Node.js** 18+ and npm
- **Python** 3.9+
- A **Google Maps Platform** API key with **Places API (New)** enabled — for the collector.
- *(Optional)* an **Anthropic** API key — for AI openers. Without it, scoring/ranking still work
  fully and openers use a built-in template.

---

## 🚀 Setup

### ⚡ One command (recommended)
```bash
npm run setup
```
Copies `.env.example` → `.env`, installs Node + Python dependencies, and creates the Python venv.
Then add your keys to `.env` (see below) and run `npm run dev`.
> macOS / Linux (bash). On Windows, use Git Bash / WSL, or follow the manual steps below.

### Or set it up manually

### 1. Configure your keys
```bash
cp .env.example .env
```
Then open `.env` and paste your keys:
```
GOOGLE_MAPS_API_KEY=your_google_key_here
ANTHROPIC_API_KEY=your_anthropic_key_here   # optional
```

### 2. Install dependencies
```bash
# Node (the web app + proxy)
npm install

# Python (the collector)
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Run the app
```bash
npm run dev
```
This starts the web app (http://localhost:5173) and the proxy (http://localhost:8787) together.
Open the localhost URL — you'll see demo data you can replace by importing your own CSV.

### 4. Collect real leads
Edit `KEYWORDS` and `CITIES` at the top of `collector.py` for your target market, then:
```bash
source .venv/bin/activate
python collector.py        # writes leads.csv
```
Back in the app, click **Import CSV** and select `leads.csv`. Done — your leads are scored and ranked.

> 💡 **Workflow tip:** the collector can't get Instagram / visuals / ad activity (Google doesn't
> expose them). Import first, let the no-website leads float to the top, then manually enrich the
> Instagram / visual fields for your short list — the score sharpens and openers get more precise.

---

## 🔑 Getting the API keys

**Google Maps (`GOOGLE_MAPS_API_KEY`)**
1. Create/select a project: https://console.cloud.google.com/projectcreate
2. Enable billing (required by the Places API): https://console.cloud.google.com/billing
3. Enable **Places API (New)**: https://console.cloud.google.com/apis/library/places.googleapis.com
4. Create the key: https://console.cloud.google.com/apis/credentials → *Create credentials → API key*

> ⚠️ The Places API is **billed per request** (with a monthly free allowance). Each `city × keyword`
> is up to 3 requests. Keep your `CITIES`/`KEYWORDS` lists tight and check pricing for your volume.

**Anthropic (`ANTHROPIC_API_KEY`)** — optional
- Create a key: https://console.anthropic.com/settings/keys

---

## 🔐 Security

- API keys live only in `.env`, which is **gitignored** — never commit it.
- The browser calls a same-origin `/api/generate` route that Vite proxies to `server.js`; your
  Anthropic key is used **only server-side** and never ships to the frontend.
- `leads.csv` is also gitignored (it's your generated data, not source).

---

## 🗂️ Project structure

```
collector.py        # Google Places → leads.csv
server.js           # local proxy that holds the Anthropic key
vite.config.js      # proxies /api → http://localhost:8787
index.html
src/
  main.jsx
  App.jsx           # the engine: scoring, ranking, openers, UI
.env.example        # copy to .env and fill in your keys
requirements.txt    # Python deps (requests, python-dotenv)
package.json        # Node deps + scripts
```

---

## 🤖 Built to work with Claude Code

This repo ships with a `CLAUDE.md` so you can set it up conversationally: open the folder in
[Claude Code](https://claude.com/claude-code) and say *"Read CLAUDE.md and set the project up."*

---

## 📄 License

[MIT](LICENSE) © 2026 Mariia Nechyporuk
