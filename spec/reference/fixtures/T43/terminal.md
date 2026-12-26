# T43 · An advance ending on the game result

## Admission to this diagnostic

Check only raw, private, AI-only captures produced by the specified scfa-re server under the original standalone-3840 launcher. A trusted observer must record the exact file length and SHA-256 immediately on normal server exit, before playback, and confirm both again afterwards. Retain the independent manifest and match identities and both launch records. Verify the standard tool, registry and path receipts as for the normal trial. A file and a digest computed from that file after the fact cannot establish custody. This procedure does not apply to an imported replay or a replay received over the network.

Let E be the live result beat. [The normal trial contract](../../../changes/2026-12-24-trial.md) requires E + 1 to E + 99 unit advances. Retain that definition, the normal validator, all old verdicts and the live-only requirements. When a capture contains exactly E unit advances, classify the following additional observation independently. Do not classify a short file with fewer than E, a sequence padded after capture, or an absent or mismatched verification command.

## Why this boundary matters

In the pinned engine, `src/moho/sim/SimDriver.cpp` at 773–775 and 1319–1332 publishes an opening sync at zero. Dispatch 1 through E calls UpdateStates before publishing each result. See lines 1017–1072. Thus E executed transitions can account for E + 1 state rows. `src/moho/net/CReplayClient.cpp` at 177–239 can supply closure at EOF. Closure on its own cannot prove that the last played action was in the file. Require the actual E transitions, their authentic scheduled reports, and observed server and reader game end at exactly E. The last two published reader rows after E are shutdown, outside the live comparison.

## Required checks

1. The record is intact and accounted for by one selection of source zero, unit advances and checksum reports only. Require exact byte closure, the original negative focus, identities, player controls, field, declared order, revision and settings. No gameplay commands, other operations or repeated selection. Every report must have a following real advance. Require E positive and not a multiple of 50. A report for E itself needs a later advance.
2. Require the normal successful process statuses and logs, explicit victory, productive opposing AI players and no forced stop. The independently launched reader must show the same E, a correct summary including both shutdown rows, no desync, crash or mismatch, and an exact verdict. Compare every live state and every scheduled check with the reader and every command report with the server. All normal sample order, lag, digest and source rules apply. Never synthesize, discard or edit a command.
3. Emit an additional receipt only after this complete comparison. Report E transitions, E + 1 live rows, E + 3 total reader rows, scheduled and reported counts and first source. Record the outcome as a result-boundary observation separate from the normal strict acceptance flag. Preserve the strict failure and nonzero CLI exit. A matching observation is limited to verified local playback of this capture.
4. Test one whole-advance truncation, a stale digest, wrong length, nonterminal, mismatched endpoints, command omissions, an altered check, a changed final state, bad closure and the neighboring strict interval with synthetic fixtures. Test the actual sim-17 Glasswater Narrows capture without changing its bytes or strict verdict.

## Repeating the timing trials

Allow the existing local native trial command to take an optional trailing `--lead-ms N` with the value of the server's command lead. Preserve the launch without this option by default. Record the exact value in the native launch arguments. Restrict the comparison to whole milliseconds from zero to the measured default of 150, so only reductions are tested. Exclude the reader, desktop and LAN paths. Preserve the recorded seed, speed, settings, roster and assertion logic.

A separate timing probe at 40 ms should test whether the slower eight-player A02 session can keep a final scheduled report without dropping to E advances. Repeat the A18 reference and A16 positive control on their prior build. The risk at 40 ms is an extra report in short games that end immediately before a scheduled beat. If either problem recurs, keep the default for regular trials and report the limitation.
