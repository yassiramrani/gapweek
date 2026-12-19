# GapWeek

**Tagline**  
Spot the week you run out of cash, test a late grant and draft a request for a bill date that works.

**Division**  
College/University

## Inspiration
A grant can cover a school bill on paper and arrive four weeks too late. We wanted students to see that difference before they commit to a payment date. Our starting question was simple. Can someone who finishes the semester $980 ahead still be $640 short in February?

## What it does
GapWeek maps a 16-week semester and compares alternative dates for one school bill and one aid payment. Students can preview a change, stress-test a delay of up to three weeks, and draft a specific request to the school. They can inspect every weekly total, save a CSV and print their plan. No bank login is required.

## How it works
A browser-based JavaScript engine ranks feasible date combinations by their worst shortfall and how far the dates move. A second check finds the earliest bill week that survives all four delay scenarios. The local Node.js server uses the GradBuddy Plan API to turn a fixed sample student's annual tuition, aid and living costs into semester inputs. The dates and weekly income are simulated. The offline version clearly labels its saved API example.

## What surprised us
In the campus job example, moving the bill from week 1 to week 5 closes a $640 gap. A one-week delay immediately brings back a $680 shortfall. Moving the bill to week 8 covers all four tested dates. In the saved GradBuddy example, even perfect timing leaves a $2,016 deficit. The two students need different conversations with their schools.

## How we checked it
We tested the search across all 256 starting bill and aid week pairs, checked that date changes preserve the term total, and compared the worst-delay shortcut with all four explicit delay cases. We also tested online and offline use. These are software checks and illustrative scenarios. Student outcomes have yet to be measured.

## Next steps
Test with student support staff and volunteers using fictional examples. Measure whether students identify the first shortfall and ask about a feasible date. Add multiple aid installments and exact-day cash flows.

## Tools and disclosure
HTML, CSS, JavaScript, SVG, Node.js, GradBuddy Plan API. OpenAI Codex helped choose the idea, write and debug the application, test it and prepare this submission and video. The app uses a deterministic calendar search. The video uses synthetic English narration.

## Review before posting
Confirm the actual contributors and their roles, adjust the narrative to match their work, and include only registered team members. Add a public source repository and an accessible demo video link after approval. Select the GradBuddy track if available. Confirm Discord membership and report only workshops actually completed. No project has been submitted.
