# ShahdGPT

A lightweight local static web app for chat and image generation with a same-origin Node proxy. Designed to be run locally and to keep API keys out of the repo.

## Features
- Chat (OpenAI models)
- Image generation (OpenAI images first if configured, falls back to Pollinations AI)
- Vision & Speech stubs wired to OpenAI models
- Responsive UI with collapsible sidebar and copyable messages

## Files
- [index.html](index.html) — app shell and layout
- [styles.css](styles.css) — styling and responsive rules
- [js/app.js](js/app.js) — frontend logic, rendering, and event handlers
- [server.js](server.js) — static file server + `/api/image` proxy and fallback logic
- [config.js](config.js) — local configuration (NOT committed; gitignored)
- [locales/en.js](locales/en.js) and [locales/ar.js](locales/ar.js) — localization strings
- [package.json](package.json) — start script and deps
- [.gitignore](.gitignore) — ignores `config.js` and other files

## Requirements
- Node.js 16+ (or newer)

## Setup (local)
1. Clone or copy the project to your machine.
2. Install dependencies (if any extra packages were added):

```bash
npm install
```

3. Create `config.js` in the project root (this file is ignored by git). Example minimal `config.js`:

```js
window.APP_CONFIG = {
  openAiApiKey: "", // Optional: add your OpenAI API key here if you want OpenAI image/chat features
  imageModel: "Pollinations AI",
}
```

Note: `config.js` is intentionally gitignored so you can keep secrets locally. Do NOT commit your API keys.

## Run
Start the local server (serves the static app and provides the image proxy):

```bash
npm start
# or
node server.js
```

Open the app at: http://127.0.0.1:3001/

## Image backend behavior
- When you request image generation in the UI, the browser calls `/api/image` on the same origin.
- `server.js` will attempt the OpenAI Images API first if `openAiApiKey` is configured in `config.js`.
- If OpenAI fails (no key, quota, or error), `server.js` falls back to Pollinations (https://image.pollinations.ai) which is used as a free fallback.

You can test the endpoint directly with curl:

```bash
curl -X POST "http://127.0.0.1:3001/api/image" -H "Content-Type: application/json" -d '{"prompt":"a neon city at dusk"}' --output result.png
```

## Models used (current wiring)
- Chat: `gpt-4o-mini` (OpenAI)
- Image: OpenAI Images (if API key present) -> Pollinations AI fallback
- Vision: `gpt-4o-mini` (OpenAI)
- Speech/TTS: `gpt-4o-mini-tts` (OpenAI)

These are the models referenced by the app logic; replace or configure them as you prefer.

## Git / GitHub guidance
- Ensure `config.js` is in `.gitignore`. Verify with:

```bash
git check-ignore -v config.js
```

- To push the repo to GitHub (no secrets):

```bash
git init
git add .
git commit -m "Initial commit - ShahdGPT local app"
git remote add origin https://github.com/<your-username>/<repo>.git
git push -u origin main
```

If you accidentally committed secrets earlier, remove them from history before pushing. Simple options:

- Use the BFG Repo Cleaner (recommended for ease): https://rtyley.github.io/bfg-repo-cleaner/
- Or with git-filter-repo (modern replacement for filter-branch):

```bash
# example: remove config.js from history
git filter-repo --path config.js --invert-paths
```

## Troubleshooting
- Port already in use (EADDRINUSE): find and stop the process on Windows PowerShell:

```powershell
Get-NetTCPConnection -LocalPort 3001 | Select-Object -Property LocalAddress,LocalPort,OwningProcess
Stop-Process -Id <OwningProcess> -Force
# or
taskkill /PID <PID> /F
```

- If `/api/image` returns errors, check server console output. For debug requests you can run:

```bash
curl -v -X POST "http://127.0.0.1:3001/api/image" -H "Content-Type: application/json" -d '{"prompt":"test"}'
```

## Security notes
- Never commit real API keys. Keep them in `config.js` which is gitignored.
- If you intend to deploy this publicly, move secrets to a secure server-side store and restrict access. Do not serve secrets to the browser.


Enjoy — ShahdGPT
