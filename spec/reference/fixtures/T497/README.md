# T497 · Local play and independent installation exchange

Two relocated sim-106 installations finished Arsenic Ford with the
[pinned engine and settings](../../../changes/2026-12-31-play-exchange.md).
In a separate test copy of the play installer, set the edition to
sim-106 and the Local manifest to the P digest below. The shipped
installer stayed on sim-100. Build I with the independent assembler.
Use the T482 setup and distinct new roots. Verify both installations
after moving them, then run the exchange once.

```powershell
node tools/independent-exchange.mjs --edition sim-106 'A16 P' 'A16 I' paired01
node --test tests/play-exchange.test.mjs
```

| Role | Manifest SHA-256 |
| --- | --- |
| P · Local play | `65865841e4812e48cb51d03f9dcd047b7457e20c5be030985ce16f946e9a619b` |
| I · Independent | `d4d462bb1abbc5ad8393d2b0ec435a99a28e70e62775fd0705a85796f747d544` |

Both installations matched on the 6,370 generated files, 191
runtime dependencies and 61 scenarios. P had 14 additional files.
The two PowerShell hosts passed the relocated launch plan.

Both [writers](games.tsv) finished at beat 3,663. The [four readers](playback.tsv)
matched all 3,664 live states and all 74 stored and computed checks.
Army 2 recorded defeat at 3,581. Army 1 recorded victory at 3,633.
The native file digests differ. P wrote 3,673 advances and I wrote
3,676. Each reader kept the same recording digest before and after
playback. All four readers emitted 3,666 states, two beyond the
measured game. The shutdown rows also agreed between readers.

This is a local AI match with zero player commands, one independent
field and the same scfa-re build on both sides. It leaves player
orders, external service roles, original clients and stock fields
open. The later cargo failures on this edition leave promotion of
the play profile pending.
