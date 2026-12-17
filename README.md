# O11 · Hold the Line

V0.0.1 is a single playable match situation from the fictional Crown League. Northport lead Vale 2–1 at 67:24. The manager controls Northport. Ward is tiring, booked and defending against both King and Shaw.

## Play on iPhone

1. Open the preview link in Safari. Landscape gives the pitch the most space. Portrait keeps the controls available.
2. Tap **Review** to see three earlier plays. Keep Bell high for counters or ask him to track Shaw. **View pitch** takes you to the live view while preserving your pause.
3. In **Subs**, queue Hall for Ward. You can cancel or replace the request before the next stoppage. Only one change is pending at a time.
4. Choose **Play** and tap **1×** to set the speed. At 1× the game runs in real time during highlights. Try 8× for a quicker session. Tap **Extended** to change highlight mode. The clipboard on the pitch takes you back to the Match Centre.
5. Tap a player, use **Teams** for larger rows, or open **…** and choose **Select player**. **Tactics** edits mentality, defensive width, pressure and tracking. Check a dismissal with **Review shape** before resuming.
6. **Replays** shows the match log. A circular arrow marks incidents with footage. Use the slider to scrub. **Back to match** leaves the live result alone.
7. At full time compare Shaw’s receptions and Northport’s breaks. **Play again** asks before replacing the current scenario.

## What the simulation does

The opening score, teams, statistics and seven earlier events belong to a fixed scenario. The simulation starts at 67:24. There is no predetermined result. Every step represents a quarter second and the clock ends at 93:00, including three minutes of scenario stoppage time.

- React presents the score, roster and controls. Canvas 2D draws frames between snapshots. Vite builds the game and a separate Web Worker.
- The worker owns match state and a seeded random generator. It accepts one decision at a time. Speed changes tick batching. Player decisions use roles, match position, movement, energy, pressure and technical attributes. Vale adapt their depth to the score and change passing options depending on coverage.
- A replay uses snapshots from up to the previous ten match seconds. The most recent eight eligible plays are kept. Historical events before the start are text only.
- IndexedDB stores the active match and a previous checkpoint in a transaction on this browser origin. Edits, events, pauses and periodic updates trigger writes. A restored session starts paused. Keep one tab open at a time. Clearing site data or switching preview domains can remove access to saves. Export captures a JSON record for inspection. Import, cloud sync and offline startup are future work.
- This release approximates restarts and player movement. It does not implement full refereeing, offside, dedicated corner or penalty routines, transfer systems, complete matches or careers. Expected goals are an internal estimate. Player ratings and match balance need further calibration. All names, clubs, badges and league data are fictional.

## Verification

Use Node 24 and npm. Run `npm ci`, `npm run build`, `npm test` and `npm run sample`. For browser tests run `npx playwright install --with-deps chromium webkit` and `npm run test:browser`. Use `npm run dev` for local development. Tests can use an installed Chromium via CHROME_PATH. BASE selects a separately hosted test target. The CI workflow has read-only permissions and no publishing job.

The sample compares 200 identical starting seeds per instruction. In the first 25 minutes and 36 seconds simulated, Bell tracking Shaw reduced mean unmarked receptions from 10.04 to 2.08 and NPT counters from 14.43 to 11.29. Vale averaged 4.85 shots with Bell high and 5.66 with Bell tracking. Cover can free another lane. This sample describes this engine, without claiming real-world calibration. See `tests/sample.mjs` for the full distribution.

## Device acceptance

- Check both landscape orientations with Safari bars shown and hidden. Confirm the clock, score, commentary and match controls avoid the cutout and home indicator.
- Rotate while drafting a change. Background Safari and return. Verify the draft and pause state. Relaunch and check the latest saved minute.
- Check VoiceOver, Larger Text, Reduce Motion, Home Screen mode and a sustained run for heat, battery and rendering smoothness. These need a physical device.
- Confirm no duplicate goal or substitution after a replay. Trigger the post-match report and restart. Test a separate preview origin with disposable saves only.

## Preview isolation

This is a static Cloudflare Pages branch preview, using only the built files in `dist`. The preview project uses a separate non-production branch and no Functions, secrets, external databases or real club data. Host only the compiled assets and preserve `public/_headers`. Keep the production branch on `main`. Retire the preview independently of the Git branch. Restoring a prior preview should use its original build and a compatible save schema.

Font and dependency acknowledgements are in `public/third-party.txt`.
