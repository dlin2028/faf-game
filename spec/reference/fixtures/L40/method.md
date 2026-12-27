# L40. Can a packaged custom skirmish reach an ordinary result?

The [L35 packaged starts](../L35/findings.md) stopped on timers.
The completed private games had additional start arguments or commands.
Test the unchanged local launcher through the game result. Use the
[custom setup](../../../changes/2026-12-26-custom-skirmish.md) to
put a human with no orders against an aggressive AI. This tests
the installed application, local profiles and native replays. It
cannot qualify the FAF service, a stock field or a human opponent.

## One input on two installations

Use the [local launcher](../L35/method.md#installed-local-profile)
with PowerShell 7 on the default sim-32 installation first, then
on sim-34. Use separate working directories, launcher homes, vaults
and cache directories. Require the following manifest SHA-256 values.

| Build | Manifest |
| --- | --- |
| sim-32 | `dea6fd767e272f7f65cb24bf8c42b22d7e9b0a4cfa9e8a8a417168e47b66f762` |
| sim-34 | `b1036838e225d6d5c368956e1911e45e4a8a16685f17d6db368839a54b120d97` |

Verify all installation files before and after each run. Keep the
engine's diagnostic log separate. Require the pinned ordinary client
and script versions, nine ordered packages, own content, engine hook,
FAF 3840 fixes `0x1F` and AI brain. Match the ordered mode arguments
against `-ShowPlan`. Check the fixed, recording and timer arguments
separately. Check the decoded setup against [T01](../T01/settings.json)
and the recording against its build receipt. Record failures and
unobserved facts separately. A mount declaration alone cannot establish
every physical provider.

```powershell
.\Play.ps1 -Map relay_plain -Roster 'human:1:2,rushcheat:3:3' -Rules 'GameSpeed=fast,PrebuiltUnits=On,CheatMult=3.0,BuildMult=3.0' -Seed 10393 -TestTicks 18000
```

Use the default window size. No input script, editor, network peer,
additional engine arguments or user interaction. The first seat is UEF
on team 2 and the second is Cybran on team 3. Verify the two requests
for 3.0. Their effect on this AI remains unmeasured. Keep the player cheats setting
at its default. Require a single human source and the expected authority
for both armies. Preserve native startup commands and distinguish
actions or input from result and moderator records.

Use the [L35 desktop guard](../L35/method.md#diagnostic-and-stop-rule).
Keep all launches hidden. Run one desktop at a time. Check private
profiles, sampled endpoints, deadlines, exits and restoration. Retain
the exact commands, logs, records, diagnostics and helper attempts
privately. Do not reuse the player's profile. Stop on a competing
desktop, unexpected network or input drift. Never authorize access
through a switch or a fallback.

## End and playback

Predict defeat for the idle seat and a win for the AI before the timer.
Check both live results, army numbers and ticks. A timer without
a result fails the prediction. Do not reduce a cap after a win or
change any game settings to obtain an end. Limit total runtime of
each desktop to 40 minutes. If play stops progressing after the
result, allow 90 seconds after the final result evidence and request
a normal window close. Record a requested close, an engine timer exit
and a forced stop as different results. A forced stop cannot pass.
Keep a closed recording even when launch or shutdown fails.

1. Inspect each untouched recording using
   `node tools/replay.mjs --skirmish --advance-eof FILE`.
   Retain the physical EOF and any ordinary rejection. Check
   every record length, source selection, advance and report. Compare
   report beats with prior advances and actual 16-byte digests, including
   beat zero and the last recorded report. Strict coverage requires
   source 0 once per scheduled beat from 0 through the first Sync end
   inclusive in steps of 50, in order, with no additional reports.
   Score coverage separately from delivery and outcome. Retain late
   echoes, warnings, omissions, repeats and extra checks.
2. Use the pinned ordinary headless reader on each closed valid file
   with its own installation first. Use fresh isolated directories.
   Keep focus −1. Independently frame the Sync and lane outputs. Require
   all 5,334 registrations in order. Check actual read providers.
   Require exit zero, `GAME-ENDED` and a clean `VERDICT` with a positive
   end, zero mismatches and no crash. Compare the computed checks
   through the observed end with the stored reports. Compare
   the live and played result events, exact result ticks, winner and
   build counts. Compare the full statistics separately. Keep the
   first end, later states, unmatched reports and application status.
   Distinguish a missing live state history from a matching replay.
3. Repeat with the opposite installation. For each file compare states
   through the earlier end, all checks, each outcome, end, later rows,
   warnings, actual providers and recording hash before and after.
   Predict the other build preserves the observed result and histories
   on Relay Plain. Check the two independent writers separately. Do
   not assume equal files, delivery positions or end beats.
4. For a valid native end E with enough recorded advances to reach E,
   use the other packaged desktop with `-Replay` and `-TestTicks E`.
   Require the actual new replay process, verified input file,
   received echoes, score timing relative to quit, diagnostics and
   exit status. Record absence of any expected event. Retain helper
   identity and cleanup separately. A quit marker, missing mismatch
   text or stored result echo cannot prove independent game end.

Reopen all accepted traces independently. Require detection of changed
settings, authority, schedule, final report, timing, swapped outcomes,
missing end, a differing reader state and a changed provider. Keep a
failed comparison alongside later successes. Never repair the bytes or
carry an outcome from one role to another.
