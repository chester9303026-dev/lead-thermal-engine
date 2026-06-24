// server.js — local proxy for message generation
// Holds your Anthropic API key server-side so it never reaches the browser.
// The React app calls /api/generate; this forwards to the Anthropic API.

import "dotenv/config";
import express from "express";

const app = express();
app.use(express.json({ limit: "1mb" }));

const KEY = process.env.ANTHROPIC_API_KEY;

// Try the best model first; fall back to a faster one if it's overloaded/erroring.
const MODELS = ["claude-sonnet-4-6", "claude-haiku-4-5-20251001"];
const TRANSIENT = [429, 500, 502, 503, 529];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function callAnthropic(prompt) {
  let lastErr = "api error";
  for (const model of MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": KEY,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: 1000,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const data = await r.json();
      if (r.ok) {
        const text = (data.content || [])
          .filter((x) => x.type === "text")
          .map((x) => x.text)
          .join("\n")
          .trim();
        return { text, model };
      }
      lastErr = data?.error?.message || "api error";
      console.error(`Anthropic ${model} -> ${r.status}: ${lastErr}`);
      if (!TRANSIENT.includes(r.status)) break; // non-transient: try next model
      await sleep(600 * (attempt + 1));          // transient: brief backoff, retry
    }
  }
  throw new Error(lastErr);
}

app.post("/api/generate", async (req, res) => {
  if (!KEY) {
    return res.status(500).json({ error: "ANTHROPIC_API_KEY is not set in .env" });
  }
  const { prompt } = req.body || {};
  if (!prompt) return res.status(400).json({ error: "missing prompt" });

  try {
    const { text } = await callAnthropic(prompt);
    res.json({ text });
  } catch (e) {
    console.error("generate failed:", e.message);
    res.status(502).json({ error: e.message || "request failed" });
  }
});

const PORT = 8787;
app.listen(PORT, () => console.log(`Proxy ready on http://localhost:${PORT}`));
