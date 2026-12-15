# Teacher tutorial - raw screen captures (not linked from any page)

Raw material for the new teacher tutorial film. These files are not part of the website, and no page links to them.

- **Game recorded:** bs-multiplayer `main` at 809d906a, which is release branch claude/setup-1215 at 9df7b563 plus one NYKYTILA line. Recorded 15.12.2026.
- **How it was run:** locally, exactly as the repo's browser tests run (test/helpers/ghost-site.js, the real Netlify handlers, a throwaway local PostgreSQL). Nothing was written to production and no real licence was used. The licence key shown in the sign-in clip is the repo's test key `TBS-TEST-0001`.
- **Format:** 1366×768, H.264 mp4, about 25 fps, no audio. A drawn arrow cursor shows the clicks; the PNGs are taken without the cursor.
- **The class:** a UK-style lesson on AQA GCSE Business (8132), topic Cash flow, 45 minutes. 8 test pupils (Amelia, Oliver, Isla, Jack, Grace, Harry, Lily, Noah) in 2 firms of 4. The pupil shown is Amelia, CEO of Parkside Family Cars Croydon.
- **Time:** the gaps between steps were jumped on the test clock (as the tests do). Each clip itself plays in real time.

| Step | File (.mp4 + .png) | View | Length |
|---|---|---|---|
| Teacher sign-in | 01-teacher-sign-in-teacher | teacher | 13.0 s |
| Set up the lesson (class, topic, 45 min) | 02-set-up-the-lesson-teacher | teacher | 11.2 s |
| Create session & show PIN | 03-create-session-show-pin-teacher | teacher | 7.6 s |
| Pupil types the PIN and her name | 04-pupil-joins-with-pin-pupil | pupil | 15.6 s |
| Lobby, 8 pupils joining | 04-lobby-pupils-joining-teacher | teacher | 20.0 s |
| Make firms | 05-make-firms-sit-together-teacher | teacher | 9.3 s |
| Sit together | 05-make-firms-sit-together-pupil | pupil | 9.2 s |
| Start the game | 06-start-the-game-teacher | teacher | 8.1 s |
| Firm setup, map and vote | 07-firm-setup-map-pupil | pupil | 20.0 s |
| Firm setup | 07-firm-setup-teacher | teacher | 20.0 s |
| Picture tutorial with Vic (11 slides) | 08-picture-tutorial-vic-pupil | pupil | 25.8 s |
| Board meeting opens | 09a-board-meeting-opens-teacher | teacher | 19.1 s |
| Proposer picks an answer and writes "Why?" | 09b-board-meeting-proposer-why-pupil | pupil (Amelia, CEO) | 20.6 s |
| Voter presses Agree | 09c-board-meeting-agree-pupil | pupil (Oliver) | 19.5 s |
| Voter presses Disagree and gives a reason | 09d-board-meeting-disagree-pupil | pupil (Isla) | 20.2 s |
| Best answer card | 09e-board-meeting-best-answer-pupil | pupil | 11.3 s |
| Firms' answers and reasons | 09f-board-meeting-results-teacher | teacher | 8.2 s |
| Budget, one role page (CEO: Staff) | 10-budget-role-page-pupil | pupil | 12.1 s |
| Budget | 10-budget-teacher | teacher | 12.2 s |
| Car deals: a sell, with the chat | 11a-car-deals-sell-pupil | pupil | 20.3 s |
| Car deals: a buy, sold on to the customer | 11b-car-deals-buy-pupil | pupil | 12.9 s |
| Net position by firm (bars move as deals close) | 12-net-position-by-firm-teacher | teacher | 20.2 s |
| Pause lesson / Resume lesson | 13-pause-lesson-teacher | teacher | 12.5 s |
| Pause lesson | 13-pause-lesson-pupil | pupil | 12.9 s |
| Final results, then the podium | 14-final-results-podium-teacher | teacher | 21.3 s |
| Final results, then the podium | 14-final-results-podium-pupil | pupil | 21.5 s |
| Class report (the class pack downloads) | 16-class-report-teacher | teacher | 10.0 s |
| Download my report | 17-download-my-report-pupil | pupil | 4.6 s |
| The pupil's report page | 17b-my-report-page-pupil | pupil | 13.1 s |
| The 10-minute game's winner card | 18-ten-minute-game-winner-teacher | teacher | 20.0 s |

Extra PNGs:

- 14-final-results-*, 15-podium-*
- 16-class-report-pdf-page-1/2 (the class-report.pdf from the pack)
- 08-...-board-slide / deals-slide
- 09b sending, 10-budget-pupil-do-now
- 11a/11b offer
- 17b scrolled
- 18-...-final

`edit/` holds a rough edited cut:

- `tutorial-edit.mp4`: 1280×720, about 3:00, captions, no voice and no music.
- `tutorial-edit.vtt`: the same captions.
- `script.txt`: suggested voice-over lines with timings, for the video agent.

## What to know

- Clips 08, 04-lobby, 07, 09b-09d, 11a, 12, 14 and 18 run 20-26 s. Clip 17 is 4.6 s; 17b continues it.
- The 10-minute game card shows a **tie** (both firms £20,000). The test pupils in that short game did not finish their car deals, so neither firm made a profit. In a real class one firm wins.
- Board items 2-4 of each round were skipped on the test clock. The teacher's Budget screen therefore reads "Board item 4: 0 best of 2 firms · No answer".
- Teacher screens say "pupils" ("Ask pupils to sit with their firm", "8 pupils: group game") on the same screens where other lines say "students".
- The pupil's screen shows no Paused notice while the lesson is paused; only the clock stops. The teacher's "Session paused" toast ends in a stray "▮" glyph.
- The pupil report shows a technical line, "Question pack used: … deck_sha256_…".
- In the class report's "Who took part", the second firm's box has no firm icon.
- The old pop-up tutorial ("STEP 1 OF 8") did not appear in any clip or PNG.
