# Plans and payments (mains.calecutech.com)

Approved by Vivek on 2026-11-29. One-time plans per exam; an upgrade costs only the difference.

| Exams | Basic | Standard | Premium |
|---|---|---|---|
| KAS Main, Range Forest Officer, Divisional Accounts Officer, Chief (State Planning Board) | ₹199 | ₹449 | ₹499 |
| Every other exam | ₹99 | ₹199 | ₹249 |

- **Free:** the two most-asked topics in full; other topics show names and past questions only.
- **Basic:** all notes, memory tricks, mind maps, model answers and step-by-step solutions; quiz game; flashcards.
- **Standard:** adds Write answers (timed), the 30-day plan and the Mistakes tab.
- **Premium:** adds AI marking (20 a day), Past questions and My report.

Prices: `pricesFor` in `site/api/_lib.js`. What each tab needs: `TAB_NEED` in `site/plans.js`.

## How it works

- Course files stay in `site/data/`, but `/data/<exam>.json` now redirects away. `/api/course`
  reads them (bundled with `includeFiles`) and leaves out what the plan does not include.
  `data/index.json` stays public for the home page.
- Sign-in: Google Identity Services → `/api/login` checks the ID token → signed HttpOnly cookie.
- Pay: `/api/checkout` prices the plan (or the upgrade difference), creates a Razorpay order and
  saves it in `mains_orders`. `/api/verify` checks the signature and saves `mains_purchases`.
  An order paid but not verified (tab closed) is settled the next time the learner loads a page.
- AI marking: `/api/mark` (Premium only) calls Claude with `ANTHROPIC_API_KEY`.
- Tables (`mains_orders`, `mains_purchases`, `mains_marks`) are created on first use.

## Setup (once, in the Vercel project for mains.calecutech.com, root `site/`)

| Env var | Value |
|---|---|
| `DATABASE_URL` | Any Postgres. QuizKerala's Neon database works (tables are prefixed `mains_`). |
| `SESSION_SECRET` | A long random string (`openssl rand -hex 32`). |
| `GOOGLE_CLIENT_ID` | A Google OAuth web client ID; add `https://mains.calecutech.com` to its JavaScript origins. QuizKerala's client works. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | The QuizKerala Razorpay keys (QuizKerala's webhook ignores `mains:` orders). |
| `ANTHROPIC_API_KEY` | For AI marking. Without it, AI marking says "not set up yet". |

Until these are set, the site works for free topics and says sign-in and payments open soon.
No GST invoice is issued for these payments yet.
