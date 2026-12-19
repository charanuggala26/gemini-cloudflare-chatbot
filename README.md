# Gemini Cloudflare Chatbot

A minimal personal chatbot built with HTML, CSS, JavaScript, and a Cloudflare Worker. Gemini API calls happen on the Worker, not in the browser.

## Files

- `public/` — static frontend
- `src/index.js` — Cloudflare Worker backend
- `wrangler.jsonc` — Worker and static asset configuration

## Configure the Gemini API key

In the Cloudflare dashboard:

1. Open **Workers & Pages**.
2. Select `gemini-cloudflare-chatbot`.
3. Open **Settings → Variables and Secrets** (the exact label may vary).
4. Add a secret named `GEMINI_API_KEY`.
5. Paste your Gemini API key as its value.
6. Save, then create a new deployment.

Do not put the API key in any file or commit it to GitHub.

## Deploy

Connect this repository to Cloudflare Workers Builds / Git integration. Configure the project to use the repository root and deploy with Wrangler. The repository includes `wrangler.jsonc`.

For local development, install Wrangler and run:

```bash
npx wrangler dev
```

For a manual deployment:

```bash
npx wrangler deploy
```

The Worker serves the frontend and handles `/api/chat`.

## Notes

- The model is configured as `gemini-3.5-flash-lite` in `src/index.js`, a lightweight model recommended for new projects in current Gemini API guidance. Check your AI Studio model availability and update `MODEL` if needed.
- The frontend keeps conversation history in memory only. Refreshing the page starts a new conversation.
- This starter does not include authentication, per-user quotas, or rate limiting. Do not publish it as an unrestricted public API without adding abuse controls.
