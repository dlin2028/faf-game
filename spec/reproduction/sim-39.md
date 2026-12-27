# Rebuild sim-39 and check sustained fire and transport

**Nine of twelve active recordings match the reference throughout.**
Sim-38 matched none of these twelve. Across 3,504 live beats the number
of differing states fell from 2,990 to 35. All 77 scheduled checks
agree. Three transient failures remain. The separate short compatibility
benchmark still differs on 217 of 60,092 entries.

## Install

```powershell
.\build.ps1 -Edition sim-39 -LocalLauncher -Output 'out\Harbor Play'
.\build.ps1 -Edition sim-39 -LocalLauncher -Output 'out\Harbor Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-39 'out/Harbor Play/content' --exclude-root field --exclude-root maps
```

Use a new output for each installation. Omit `-LocalLauncher` for
historical playback or choose `-NativeLauncher` to check a private
adapter. The default remains sim-32. Each production build verified
6,500 files. Windows PowerShell and PowerShell 7 passed the adapter
plan tests. No ordinary lobby or unmodified peer joined these tests.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `67ed445d45723c93c39ea582963baa3b470d1a911b329315e36eefbf3d44cc09` |
| Local | `4cda46463b9823a41d856b5f8a2278ab08a22aad85db31a85b9c1f29f398c245` |
| Native | `cfd32601fd7c5e9300f893927619d6601c3dc2e3e7da52849adefb05f12614f7` |
| Independent | `848f9294ef53fa37670b78e50f4460b85d98503f084ae8d671faec598bd9ecd4` |

For independent assembly follow [the sim-36 procedure](sim-36.md#install)
with `--edition sim-39`, [the new forms](../forms/sim-39/changes.jsonl)
and all installer tables through [sim-39](sim-39-changes.tsv).
The 37-file brief plus assembler produced 6,295 files in isolation.
Two runs and the corresponding production files agreed byte for byte
on 2,667,565,853 bytes. With the [191 declared dependencies](../reference/runtime-inputs.tsv)
the independent installation verified 6,486 files. Sim-38 verification
rejected it on the first changed pine. Review caught a mistaken sim-38
byte count in the draft assembler. The corrected assembler reproduced
both prior and current ledgers. The regression test now checks each
extended edition against its own installer table.

## Ordinary replay test

Repeat [T114](../reference/fixtures/T114/method.md) with the installed
historical profile, same external inputs, in order 1, 1, 2, 4, 3, 3,
4, 2. Positive reads of the replacements numbered 7, 1, 5 and 1
distinct paths on final1 through final4. Both passes preserved every
live match from [sim-38](sim-38.md#ordinary-replay-test). The first
difference is still the moving commander beam at beat 12 on final3.
The per-field totals are 80, 42, 95 and 0. All four comparisons use
the unmodified simulation and separate the shutdown tail. Only final4
matches throughout.

## Combat and cargo

Use the [T113 clean field and protocol](../reference/fixtures/T113/method.md)
and [archived recordings](../reference/fixtures/T113/runs.tsv) for the
numbered cases ending in `-34`. Use the same pinned headless reader,
version, mount order and seed 9821. Compare each clean playback on
the installed sim-38 and sim-39 historical packages to two matching
reference playbacks using the [T01 providers](../reference/fixtures/T01/pins.tsv).
Verify all 5,334 registration rows. Keep each capture fixed, including
its original reports. A changed playback can disagree with the old
writer and agree with the reference playback on the same commands.
Compare computed reports directly. Require the state, whole view and
ordered entries at every beat from zero through the cap. Keep values
past the cap separate. Repeat with observation and reject any live
difference from the clean run.

| Case | Live beats | Unequal states on sim-38 | Unequal states on sim-39 | What changed |
| --- | ---: | ---: | ---: | --- |
| 08, 10 · URA0104 cargo | 842 | 816 | 0 | S at 43, F and N at 62, release at 252 |
| 12, 14 · XEA0306 cargo | 842 | 816 | 0 | S at 38, N at 62, F at 69, release at 244 |
| 28 · URA0104 air | 221 | 39 | 4 | Tenth hit at 43, 356 HP left |
| 32 · URA0104 ground | 221 | 187 | 0 | Third hit at 53, 1,488 HP left |
| 36 · URS0201 ground | 221 | 200 | 0 | Eight damage callbacks through the cap, 580 HP left |
| 40 · URS0201 air | 221 | 210 | 0 | Aircraft lands in water, dies and sinks |
| 44 · XEA0306 air | 221 | 208 | 12 | All four racks continue beyond the first outlet |
| 48 · XEA0306 ground | 221 | 43 | 19 | Fourteen hits, 1,290 HP left |
| XSS0302 water to air | 69 | 57 | 0 | Ten pairs of shots, 444 HP left |
| UAS0304 cruise | 425 | 414 | 0 | Five launches, four impacts, 43,000 HP left |

The [XEA0306](../changes/2026-12-27-cargo.md) and
[URA0104](../changes/2026-12-27-second-carrier.md) specifications correct both
sides of attachment. All four passenger recordings agree on the pickup
approach, carriage and release. Keep the separate [firing rules](../changes/2026-12-27-firing-points.md)
and [sinking origin](../changes/2026-12-27-sinking.md). Correcting the
aircraft model alone left 125 unequal views. Holding its root in the
landing action restored every one.

The remaining live differences occur on beats 14–17 of 28, 15–26
of 44 and 14–32 of 48. The alternative sloping slide on URA0104
left all four unequal states. Keep the simpler forward slide.
The full set contains 40,281 entries on sim-39 and 40,282 on the
reference. One early projectile in 48 has a different lifetime.
Six hold controls (26, 30, 34, 38, 42, 46) stayed unchanged. None
of the 59 unequal scheduled checks on sim-38 remains. This example
shows why matching only periodic reports would miss a gameplay error.

### Two new water recordings

Use the T113 actor field and the pinned ordinary sim-38 writer. Place
the initial commanders on hold. Wait five ticks in a scenario thread
before creating the actors in order with identity orientation and
the indicated layers. Hold all of them, wait four ticks and allow
the shooter to fire. Keep the standard T113 header, including both
armies, and measure from beat 0. Wait one tick at a time through the
cap minus two. Keep the capture, game data and logs private.

* Air, cap 68. Create XSS0302 in army 1, Water at (112,12,160),
  then UEA0107 in army 2, Air at (120,20,182). Move the target to
  (104, surface height, 182). The two shots per side appeared in
  successive pairs at 16 and 17 and repeated every 11 ticks. The
  sim-38 control fired once and left 500 HP.
* Cruise, cap 424. Place UAS0304 at (112,12,192) and a UES0103
  spotter at (164,12,208) in army 1. Target UES0302 in army 2 at
  (164,12,192). All start in Water. Issue one attack by UAS0304.
  Expect launches at 11, 111, 211, 311 and 411. Reused projectile
  identifiers must be counted again after removal. Sim-38 lost the
  second outlet and left 49,000 HP.

| Capture | SHA-256 |
| --- | --- |
| Air | `7e05c324aee701348767c06c67f0c52f6aa4212eef7fbb72e4e785654aa60da0` |
| Cruise | `5445121090258be18c56945e4c3291e7897b176dfdb5eaa058b2eae830cf26e8` |

These are private recording identities. Neither test covers manual
strategic launches or interception of an incoming missile.

## Scope

The [18 file changes](sim-39-changes.tsv) cover eleven level-zero
models and seven actions. The independent encoders reproduce all
1,702 model and action files. The declaration check reports 148
remaining gaps. The same 20 confirmed absences are preserved. It
does not count all numeric calls, death effects or cargo choices.
The [prior visual limitations](sim-38.md#visual-scope) still apply.

The three [split pine children](../changes/2026-12-27-split-pine.md)
matched the reference children on both [T91 recordings](../reference/fixtures/T91/method.md)
with the same generated group. An independent control using the
reference group matched all 722 live states through beat 360 on
the same recordings. With the generated group, `pquiet` still
differs from the full reference on one state and `pqueue` on 226
states and five checks. Exact group placement remains unresolved.
Original map inputs are confined to comparison runs.
