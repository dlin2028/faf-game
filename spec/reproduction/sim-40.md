# Rebuild sim-40 and check naval and air combat

**All 24 focused recordings match the reference through their live caps.**
On the same commands, sim-39 matched nine. The independent creation
benchmark still differs at beat 12. Neither comparison establishes
interchangeability of complete games.

## Install

```powershell
.\build.ps1 -Edition sim-40 -LocalLauncher -Output 'out\Shoals Play'
.\build.ps1 -Edition sim-40 -LocalLauncher -Output 'out\Shoals Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-40 'out/Shoals Play/content' --exclude-root field --exclude-root maps
```

Choose an unused output. Omit `-LocalLauncher` for the historical
profile or select `-NativeLauncher` for private adapter tests. All
three verified 6,500 files. The adapter plan tests passed on both
Windows PowerShell and PowerShell 7. No lobby service or unmodified
peer participated.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `9b0e9c5f1a5515482ce20d11aa7577f73acf7d086c05518cf48839e153ddddff` |
| Local | `4a00e7236b132f292765b961a45df8ce3e214f069088cc7d3fff812d4fa2a60a` |
| Native | `c94e6d7d9a6106b0dfb5f09d826ccb99943715df7ed64084db4b9906208294c7` |
| Independent | `d2c0acffc2ef2251fa51e87a9df26da9619bd570d070a0f1efb035d9d988f218` |

Follow the [independent assembly procedure](sim-36.md#install) with
`--edition sim-40`, [these forms](../forms/sim-40/changes.jsonl)
and all tables through [sim-40](sim-40-changes.tsv). Two isolated
rebuilds and production agreed on all 6,295 files and 2,667,616,009
bytes. The independent installation with the [191 runtime inputs](../reference/runtime-inputs.tsv)
verified 6,486 files. Verification as sim-39 rejected the UAS0201
model. An initial comparison stopped on the old count of 18 changes.
The corrected check applied exactly seven model and five action
changes to the prior manifest, then verified the entire output.
The size test now reads the installer table for every extended edition.

## Combat and cargo

Use the [sim-39 protocol and twelve recordings](sim-39.md#combat-and-cargo).
For the [twelve new recordings](sim-40-recordings.tsv) use the same
T113 field and seed 9821 with the historical sim-39 writer. Keep
the scripts and recordings private. Repeat each with the [T01 inputs](../reference/fixtures/T01/pins.tsv)
on the same scfa-re reader, then compare the installed historical
profile on those commands. The table counts unequal states from
beat zero through the inclusive cap.

| Recordings | Live states | Unequal on sim-39 | Unequal on sim-40 | Scheduled checks matched on sim-40 |
| --- | ---: | ---: | ---: | ---: |
| Prior twelve | 3,504 | 35 | 0 | 77 / 77 |
| [Escorts](../changes/2026-12-27-escorts.md#exercise-the-same-commands) · f01, l01, d01, g01, w01, b01, r01, s01 | 1,228 | 1,121 | 0 | 28 / 28 |
| [Battleship](../changes/2026-12-27-target-pivots.md#returning-fire) · t01, h01 | 444 | 406 | 0 | 10 / 10 |
| [Shuttle](../changes/2026-12-27-air-transport.md#acceptance) · j01, k01 | 842 | 824 | 0 | 18 / 18 |
| Total | 6,018 | 2,386 | 0 | 133 / 133 |

* [Turret projection](../changes/2026-12-27-turret-projection.md)
  restores beats 14–17 of case 28. [Two speeds](../changes/2026-12-27-two-speed.md)
  restore the first shots in 44 and 48, including the missing live entry.
* The water tests exercise firing pivots on both shooter and target.
  The [scout descent](../changes/2026-12-27-scout.md) matters after
  friendly damage in t01. Six damage events now remove 18,000 HP.
  [Exhaust placement](../changes/2026-12-27-air-transport.md#place-the-exhausts-on-the-generated-outlets)
  controls the water test when an aircraft dies.
* Load S, F, N in j01 and N, F, S in k01. Both runs take all three
  passengers and agree through the unload. Sim-39 took only two.

Both installed passes matched the reference states, views, 40,282
earlier and 33,161 new ordered entries and every scheduled check.
All six hold controls (26, 30, 34, 38, 42, 46) preserved the sim-39
streams. Compare live results directly. The new recordings store
44 scheduled checks from the old writer that disagree with the
reference. A corrected reader also disagrees with those stored
values. Do not change the verdict or discard these reports.
The two runs can differ after the cap. A preliminary runner failed
to locate a01 and the remaining controls ran separately. The installed
passes each covered all 30 cases in opposite orders.

## Ordinary replay test

Repeat [T114](../reference/fixtures/T114/method.md) in order 1, 1, 2,
4, 3, 3, 4, 2. Positive reads covered six, two, one and one changed
files respectively on final1 through final4. Both passes preserved
the [sim-39 result](sim-39.md#ordinary-replay-test) on all 60,092
ordered entries. Final1 differs on 80 entries starting at beat 14,
final2 on 42 at 13 and final3 on 95 at 12. Final4 matches throughout.
The moving repair and weapon controls still need independent motion
rules. Extra shutdown packets occurred in runs 1, 5 and 8.

The [attachment check](../inventory/attachments.md) finds 128 unresolved
pairs, down from 148. Twenty are also absent on the reference. Keep
those absences. The [visual limits](sim-38.md#visual-scope) still apply.
This comparison does not qualify defensive interception, submerged
combat or complete matches.
