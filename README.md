# AuthReady

AuthReady helps prior authorization staff at small orthopedic clinics to send complete, evidence-backed insurance requests the first time, with fewer preventable denials and less paperwork.

**Live demo:** https://authready-copilot.vercel.app (synthetic data only, no login)

This is a demonstration. It is not HIPAA compliant or certified, gives no medical advice, and never contacts a real payer. Do not enter real patient information.

## Setup

```sh
npm install
npm run dev
```

## Environment variables

| Name | Needed | Purpose |
|---|---|---|
| `SESSION_SECRET` | Yes on Vercel, 32+ characters | Signs the session cookie and the browser-held demo state |
| `ANTHROPIC_API_KEY` | No | Turns on live AI. Without it every answer is rule-based and labelled "Sample answer (no live AI)" |

## Architecture

- `src/data/rules.ts`, `src/data/sources.ts`: rules, payers, sources and the 14 knowledge entries.
- `src/lib/engine.ts`: eligibility, checklist, readiness, risk, deadlines and the status machine. Plain code, no AI.
- `src/lib/agents.ts`: Intake (A), Guide (B) and the code-only Checker (C), with keyword retrieval.
- `src/lib/server.ts`: signed cookie, HMAC-signed sandbox, input limits, live-call limits.
- `src/app/api/*`: every action is validated and authorized on the server. The server stores nothing.

See `/architecture`, `/data` and `/security` in the app for the full picture and the known gaps.

## Tests

```sh
npm run build && npm start
node scripts/verify.mjs http://localhost:3000
node scripts/verify.mjs https://authready-copilot.vercel.app --save
```

The script checks every route, the server side of features F1 to F9, refused and invalid requests, internal links, 12 AI cases and a fairness check. `--save` writes `src/data/test-results.json`, which `/audit` and `/features` display.

## Limitations

- Live AI mode is written but untested: no API key was available during the build.
- Only the CMS-0057-F fact sheet could be opened. Rules from other sources are marked "needs verification".
- All payers, policies and patients are fictional; eligibility and payer responses are simulated.
- An older signed copy of the demo state can be replayed by the same visitor. A database is needed to prevent this.
