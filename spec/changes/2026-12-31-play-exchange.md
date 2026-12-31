# T497 · Play installation and independent replay exchange

Extend the [T482 procedure](2026-12-30-independent-replay.md) to
the Windows local play profile. Preserve the default build, the
three-argument T482 command, all earlier manifest checks and the
historical results. Keep the two experiments separate.

## Inputs

Use the [T493 content](2026-12-31-production-edition.md) and two
different routes to the same simulation. P is the sim-106 Local
installation from `Install-Play.ps1`. I is built by the independent
assembler in a fresh staged directory and installed with the
reproduction desktop tool. Both use the pinned engine and runtime.

| Role | Files | SHA-256 of manifest.json |
| --- | ---: | --- |
| P | 6,575 | `65865841e4812e48cb51d03f9dcd047b7457e20c5be030985ce16f946e9a619b` |
| I | 6,561 | `d4d462bb1abbc5ad8393d2b0ec435a99a28e70e62775fd0705a85796f747d544` |

Use only this pair when the exchange command has the prefix
`--edition sim-106`. Match the manifest digest to the designated
role before admitting any launch or replay. Require exact identity
of the 6,370 generated files (2,691,127,329 bytes), the 191 runtime
files and all 61 scenarios. Check P's 14 additional files against
its own manifest. Reject a different launcher, build, role order,
revision, shared file, overlapping output or altered inventory.
Keep the independent access rule bound to the exact revision and
digest of each verified reconstruction.

## Verification

Install in new paths, move both trees, verify the final paths and
exercise the plan on both supported PowerShell hosts. Retain the
profile's previous failure and race checks. Run the T482 plan on each
side. Compare both writers, both own readers and both cross readers
under T482's state, check, outcome, file access and shutdown rules.
Preserve all attempts and report the first unequal observation, if any.
Do not advance the shipped play profile until the relocated installs
and the exchange pass, the installed regression portfolio has no new
live failures and the S28 and S52 long stock regressions pass.

This exercise covers two independent installations of the same
engine and rules. It does not establish an external service match,
original-client compatibility or public redistribution rights.
