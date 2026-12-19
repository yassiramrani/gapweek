# GapWeek

**College/University · Cosmo Hacks 2026 · Tech for Student & Community Life**

Can a student finish a semester $980 ahead and still miss the first bill? Yes. GapWeek finds the week that a budget breaks, the smallest timing change that can help, and whether the change survives a late grant.

![GapWeek balance and preview](preview.png)

[Try the interactive demo](https://yassiramrani.github.io/gapweek/) · [Watch the 2-minute walkthrough](https://yassiramrani.github.io/gapweek/demo.html)

## Run it

With Node.js 22 or newer, run `npm start` from the repository root to launch the local server. Use `npm test` to run the checks and `npm run build` to rebuild the offline file. No dependency installation is required.

Open **GapWeek.html** in a modern browser. Everything works offline, including a saved GradBuddy sample. Refresh clears edits. No install, account, or analytics.

For the **live GradBuddy API**, run `node server.mjs` with Node.js 22+ and open http://127.0.0.1:4177/ . Select **GradBuddy · Minnesota**. Look for “Live API” or “Saved API sample.” Stop the server with Ctrl+C. No packages or keys are needed.

## Try this in one minute

1. Start with Campus job + grant. Inspect week 4. The balance is −$640 even though the final week ends at +$980.
2. Preview a week 5 bill. The timing gap disappears. Scroll to the delay test. One week late brings back a $680 gap.
3. Preview a week 8 bill. Every tested delay now has a $0 gap. Open the editable request to see the precise week to ask for. The app cannot send messages or change school records.
4. Undo, select the Minnesota example and check the ending balance. In the saved example, timing alone leaves a $2,016 deficit. Change the values, inspect the ledger, print the plan or save a CSV locally.

## How the engine works

In each of 16 weeks, closing cash equals prior cash plus income and any aid, less living costs and any bill. The gap is the magnitude of the lowest negative closing balance, or zero. A negative balance represents an unmet need. No credit line is assumed.

The engine tests every permitted pair of bill and aid weeks, keeping the amounts fixed. A bill can move later and aid can move earlier. Rank by peak gap, total weeks moved, negative weeks and finally least aid movement. For 16 weeks there are at most 256 calendars and 4,096 weekly steps before sorting. The default has 16 × 5 = 80 calendars. Exhaustive search gives a transparent optimum under these rules.

The delay test keeps the selected bill fixed and shifts aid 0–3 weeks later. For nonnegative aid, delaying the credit only reduces or preserves every earlier balance. The 3-week delay is the worst case. Scan bill dates in order against that case to find the earliest one that covers all four. With aid beyond week 16, that cash falls outside the semester. Each proposed date needs school approval.

## Sponsor integration

[GradBuddy documentation](https://uat.gradbuddy.io/developers) and [OpenAPI](https://plan.gradbuddy.io/openapi.yaml). The local Node server sends the published fictional Economics sample (college 174066, MN, household income $48,000) to POST /v1/plan. Only this fixed example is sent. The server keeps a successful response in memory for five minutes and returns selected estimates and the sponsor plan link. It never receives the student's edits. The link represents the original sample only.

The client divides annual tuition and estimated scholarships by two and divides annual room, board and other costs by 32. It rounds dollars to the nearest integer. Starting cash, weekly income and bill and aid dates are hypothetical. The saved sample in sample.json contains selected API estimates from December 19, 2026. The service may update them. No personal or signed links are saved.

## Verification

Run `node --test test.mjs` and `node build.mjs` to test the model and regenerate the portable HTML. Edit index.html, engine.mjs, app.mjs and style.css, then rebuild. The live server serves only explicit app files. No database.

The tests cover late arrivals across the term boundary, positive and negative ending balances, sample conversion, and all 256 starting calendars. Browser review covered 360, 390, 768, 1024 and 1440 px, offline import, live import, undo, request wording, CSV export and the delay preview.

## Limits and credits

Whole USD, one bill, one aid payment, constant weekly income and spending. A weekly balance can hide a shortfall within the week. No interest, penalties or guarantees about disbursement. Confirm details with the school. Educational prototype with simulated scenarios and no measured student outcomes.

OpenAI Codex assisted with ideation, implementation, tests, documentation and demo production. GapWeek itself uses deterministic arithmetic and search. The demo uses synthetic narration (Microsoft Ava via edge-tts), actual app screens and FFmpeg. No prior hackathon project code was imported.
