# T43 · Final report timing

## Question

In A13 and A18 on sim-11 the final command stream includes a report beyond the last observed live beat. In a fresh A02 on sim-17 the final scheduled report is missing. Live and replay samples agree on those three games. Test whether changing the existing dedicated server's command lead can produce a complete recording of the same game. This setting is for a private local AI server only. Do not change the LAN, live peer, simulation, replay reader or acceptance checks.

In the pinned `src/server/ServerMain.cpp`, lines 169–171, 1420 and 3131–3138, the server defaults to 150 ms, accepts `--lead-ms` and uses it for local issue pacing. Published beats and recorded commands can have different horizons. A lower lead could reduce excess commands while leaving too few advances for the recording. An identical result and a good-looking end screen cannot establish recording completeness.

## Procedure

Use the exact earlier manifest, tool identities, match bytes, command policy, speed 10, limits, requested players and order of [T33](../T33/README.md). Use fresh server and reader directories and the original launch parameters apart from private paths. Set the test server lead explicitly to 20 ms. Start with A18, then A13 on sim-11. At nominal full rate this allows roughly two beats. The prediction for A18 is 3,448 to 3,450 advance commands, 69 reports, game end at 3,447 and equality of every earlier live state and check. Retain all contrary results. Test a replicate with the default 150 ms. Include a case with full historical coverage as a positive control and the sim-17 missing-report case. A run stopped before game end cannot count as a pass. If timing remains unstable, investigate an additional predeclared lead or pace separately.

Before trusting a match, verify the recorded origin, unmodified native tools, source manifest and all package files against the original receipt. Recompute the exact match using the declarative plan. Start with an empty, private, unshared runtime directory. Reopen the resulting raw recording in a fresh native reader without editing or converting it. Preserve normal checksum, digest, identity and validation behavior throughout. Keep this separate from a rerun with today's changing generator suite.

## Metrics

Apply [the reporting procedure](../T33/reporting.md) to every run. Record server and reader exits, native game end, all advance and report counts, final scheduled and recorded beats, bad command lists, full live equality with the historical server and exact winner and per-slot build counts. Compare the current replay independently against its own server. Retain any differing intervals or early stops in either comparison. A new valid recording cannot validate a previous incomplete file. Require repeated success and unaffected outcomes before recommending even a local default change.
