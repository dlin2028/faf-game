# T25 · Stock scenario controls and late actions

Repeat [T18](../T18/README.md) on the same 285 recordings. The first
checkpoint is sim-7, including the civilian and UEF changes. Its manifest
SHA-256 is `182d2d24dc8edf2ab2539280f6c7dab98a74916d6ee9a1ee87dfae5d47d4bf68`.
Use the same unmodified paired reference inputs and verify their hashes.
Keep positive map operations, registry, scheduled checks, live interval
states, missed samples and end beats separate. Compare sim-8, adding the
first T22 design and T23. A candidate is still a private development
build. Preserve regressions. This comparison does not test the independent
Atlas layouts against a mixed peer.

Use the separate T23 late game controls on the seven most involved
independent matches, 004 through 010, and the first three where feasible.
Require a hash match to each earlier recording, matching generated map
files, registry, unmodified headless reader and ordinary focus −1. Count
each successful file operation and failure for a newly measured path.
Compare the recording to its original reader as well as the old server.
Report a changed game result even when the recording no longer reached
the original consumer. A reduction in warnings after drift cannot alone
establish a fix. Use a separate fresh match with the same settings when
the run evolves differently. No test may suppress an integrity check,
modify a recording, or substitute a different model for the measured path.

Keep every T02/T03/T04 control local. No original terrain is in the
standalone install. T07 and T23 run without the reference terrain.
