# GapWeek

**College/University · Cosmo Hacks 2026 · Tech for Student & Community Life**

Project by **Yassir Amrani**.

A student can end the week with $1,420 and still be $880 short on Monday. GapWeek shows when that happens, tests alternate bill dates against late aid and prepares an editable request for the school.

[Try GapWeek](https://yassiramrani.github.io/gapweek/) · [Watch the silent walkthrough](https://yassiramrani.github.io/gapweek/demo.html)

![Daily calendar for a Monday bill and Friday grant](preview.png)

## See the hidden gap

1. Open **GapWeek.html** and select **Monday bill, Friday grant**. In the fictional semester starting January 18, 2027, week five opens with $460. Monday costs $240 and a $1,100 bill bring the balance to −$880.
2. Select Friday, February 19. Pay and aid add $2,300. The week ends at +$1,420. Select **Weekly totals** to see why end-of-week accounting reports a $0 shortfall, then return to **Day by day**.
3. Select **On-time aid** and try **+1 week** in the delay test. A February 20 bill works on schedule but now leaves a $920 shortfall.
4. Select **Delay tested**. March 13 covers delays through three weeks when bills post first. Turn on **Weekday extensions only** to move the proposed Saturday to Monday, March 15. Set the latest date to March 12 to see the remaining gap.
5. On **As entered**, open the support planner beneath the delay test. It shows the minimum additional cash required across all four delays, the latest safe arrival date, and any deficit remaining at semester end. Simulate that amount, then move it one day later to see why late help cannot undo an earlier gap. Prepare an editable support summary with the amount, date, and remaining gap to discuss with the school. The simulation is separate from the calendar, assumes non-repayable support available before the day’s transactions, and sends nothing.
6. Inspect a day by tapping a square or using the previous and next buttons. With a square focused, use left/right for weeks and up/down for days. Export the selected scenario as a daily CSV. The editable note always uses the delay-tested date. It sends nothing.

## Run it

With Node.js 22 or newer, run `npm start` from the repository root to launch the local server. Use `npm test` to run the checks and `npm run build` to rebuild the offline file. No dependency installation is required.

Open **GapWeek.html** in a modern browser. Everything works offline, including a saved GradBuddy sample. Refresh clears edits. No install, account, or analytics.

For the **live GradBuddy API**, run `node server.mjs` with Node.js 22+ and open http://127.0.0.1:4177/ . Select **GradBuddy · Minnesota**. Look for “Live API” or “Saved API sample.” Stop the server with Ctrl+C. No packages or keys are needed.

## Try the original weekly example

1. Start with Campus job + grant. Inspect week 4. The balance is −$640 even though the final week ends at +$980.
2. Preview a week 5 bill. The timing gap disappears. Scroll to the delay test. One week late brings back a $680 gap.
3. Preview a week 8 bill. Every tested delay now has a $0 gap. Open the editable request to see the precise week to ask for. The app cannot send messages or change school records.
4. Undo, select the Minnesota example and check the ending balance. In the saved example, timing alone leaves a $2,016 deficit. Change the values, inspect the ledger, print the plan or save a CSV locally.

## Day-by-day engine

The daily model treats a semester as 112 calendar days. Specify a payday, a weekly cost day, the expected aid date, a bill date and an optional one-off cost. Each day has two posting phases. Changing their order tests which funds are available before a debit. A day counts as short when a phase ends below zero.

For each aid delay, the engine first builds a timeline without the tuition bill. For a candidate date, earlier balances stay unchanged and every balance from the debit onward falls by the amount of the bill. A forward pass tracks the lowest balance before the debit and a backward pass tracks the lowest balance from that point forward. Combining the two yields the largest shortfall at every bill date in linear time for each scenario.

The planner keeps the original date and only considers extensions up to the chosen limit. It can exclude weekend extensions. It tries four delays from zero through three weeks, minimizes the worst shortfall and breaks ties by earliest date. The on-time comparison optimizes only the zero-delay case. No extra funding is assumed. Weekly previews feed their dates into the daily model. Daily cards leave the weekly inputs intact.

The simulator assumes a constant weekly income and bundles weekly living costs into a single debit. A one-off cost applies only in the daily model. It does not model holidays, interest, fees, or exact intraday settlement. All dates require confirmation by the school. The exported CSV contains your entered numbers. Keep it private.

## Weekly engine

In each of 16 weeks, closing cash equals prior cash plus income and any aid, less living costs and any bill. The gap is the magnitude of the lowest negative closing balance, or zero. A negative balance represents an unmet need. No credit line is assumed.

The engine tests every permitted pair of bill and aid weeks, keeping the amounts fixed. A bill can move later and aid can move earlier. Rank by peak gap, total weeks moved, negative weeks and finally least aid movement. For 16 weeks there are at most 256 calendars and 4,096 weekly steps before sorting. The default has 16 × 5 = 80 calendars. Exhaustive search gives a transparent optimum under these rules.

The delay test keeps the selected bill fixed and shifts aid 0–3 weeks later. For nonnegative aid, delaying the credit only reduces or preserves every earlier balance. The 3-week delay is the worst case. Scan bill dates in order against that case to find the earliest one that covers all four. With aid beyond week 16, that cash falls outside the semester. Each proposed date needs school approval.

## Sponsor integration

[GradBuddy documentation](https://uat.gradbuddy.io/developers) and [OpenAPI](https://plan.gradbuddy.io/openapi.yaml). The local Node server sends the published fictional Economics sample (college 174066, MN, household income $48,000) to POST /v1/plan. Only this fixed example is sent. The server keeps a successful response in memory for five minutes and returns selected estimates and the sponsor plan link. It never receives the student's edits. The link represents the original sample only.

The client divides annual tuition and estimated scholarships by two and divides annual room, board and other costs by 32. It rounds dollars to the nearest integer. Starting cash, weekly income and bill and aid dates are hypothetical. The saved sample in sample.json contains selected API estimates from December 19, 2026. The service may update them. No personal or signed links are saved.

## Verification

Run `node --test test.mjs` and `node build.mjs` to test the model and regenerate the portable HTML. Edit index.html, engine.mjs, app.mjs and style.css, then rebuild. The live server serves only explicit app files. No database.

Ten model tests include an independent posting-by-posting check of 48 seeded budgets × 112 dates × 4 delays (21,504 cases), all 256 starting weekly calendars, weekend and latest-date constraints, a one-off debit and aid falling outside the term. For optional UI tests in a disposable copy with Chrome, run `npm install --no-save --package-lock=false playwright@1.62.1` followed by `node browser.cjs`. The test writes synthetic screenshots into review/.

The support planner checks all four delay scenarios and separates shortfalls before the support date from those a hypothetical credit could cover. Its tests compare 1,152 independent scenario simulations and verify the exact minimum and latest safe date. No funding, borrowing, or school approval is assumed.

The tests cover late arrivals across the term boundary, positive and negative ending balances, sample conversion, and all 256 starting calendars. Browser review covered 320, 390, 768, 1024 and 1440 px, offline import, live import, undo, request wording, CSV export and the delay preview.

## Limits and credits

Whole USD, one bill, one aid payment, constant weekly income and spending. A weekly balance can hide a shortfall within the week. No interest, penalties or guarantees about disbursement. Confirm details with the school. Educational prototype with simulated scenarios and no measured student outcomes.

OpenAI Codex assisted with ideation, implementation, tests, documentation and demo production. GapWeek itself uses deterministic arithmetic and search. The silent walkthrough uses browser captures of the daily and weekly models with on-screen explanations. No prior hackathon project code was imported.
