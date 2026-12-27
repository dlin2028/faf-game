# Rebuild sim-41 and verify aircraft weapons

**All seven new attack recordings match the reference through their
live caps.** Sim-40 matched none. The [prior 24 recordings](sim-40.md#combat-and-cargo)
and [19 earlier carrier cases](../reference/fixtures/T82/regression-cases.tsv)
preserved all live matches. The separate four-case creation test
still differs from beat 12.

## Install

```powershell
.\build.ps1 -Edition sim-41 -LocalLauncher -Output 'out\Flight Play'
.\build.ps1 -Edition sim-41 -LocalLauncher -Output 'out\Flight Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-41 'out/Flight Play/content' --exclude-root field --exclude-root maps
```

Choose a fresh output directory. For historical playback omit
`-LocalLauncher`. For private adapter tests use `-NativeLauncher`.
All three installations verified 6,500 files each. The adapter plan
passed on Windows PowerShell and PowerShell 7. This test does not
use the lobby service or an unmodified peer.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `31b1c039aa4cf4d68b70e7914170a361454a6a87574604aba4dfc565ce61345a` |
| Local | `7951bf5b7986abe86bd788bf576c029144be03a0b469895cc8db0001824efb40` |
| Native | `62e6db631175a3b3e628da93f14f286e88291e00edee9f3c6e9b5504cc5ab768` |
| Independent | `d6b6c0d1273f4655d07df1f056f43c87225f209c9c5b546716a9e4eaecdb6a92` |

Use the [independent assembly procedure](sim-36.md#install)
with `--edition sim-41`, the [sim-41 forms](../forms/sim-41/changes.jsonl)
and all tables through [sim-41](sim-41-changes.tsv). Two isolated
builds matched all 6,295 generated files and 2,667,616,273 bytes
of the production installation. With the [191 runtime inputs](../reference/runtime-inputs.tsv)
the independent installation verified 6,486 files. The sim-40
verifier rejected its first changed carrier model. A damaged older
carrier initially selected the new encoder branch. The earlier
support name and parent now select the legacy checks. All historical
model and action ledgers still match.

## Aircraft and submarine

Use the [seven recorded scenarios](sim-41-recordings.tsv) and
[commands](../changes/2026-12-27-flight-weapons.md#acceptance) with
the [T113 actor field](../reference/fixtures/T113/method.md).
Compare to two matching original-data playbacks and the corresponding
observed run on the pinned scfa-re reader. Retain the stored reports
from the sim-40 writer. Both installed sim-41 passes, in opposite
orders, matched every computed check, view, state and ordered entry
through the live cap. The 27 reports that disagree with the reference
also disagree with the corrected reader. Keep the native failure
verdicts on these recordings. Separate later output.

| Case | Sim-40 differing states | Sim-41 differing states | Result observed on the reference |
| --- | ---: | ---: | --- |
| a01, b01 | 308 | 0 | Air targets fall to 3,600 HP by tick 83 |
| c01 | 189 | 0 | Battleship reaches zero HP at 201, three ticks earlier |
| d01 | 186 | 0 | Submarine reaches zero HP at 179 |
| e01 | 243 | 0 | URA0204 removes 1,500 HP |
| f01 | 243 | 0 | XSA0204 removes 2,000 HP |
| g01 | 233 | 0 | XAA0306 removes 10,008 HP |
| Total | 1,402 | 0 | 1,662 states, 29,355 entries and 38 checks |

The carrier's shared support moved to the root. That frees slot 4
for a turret without steering the beam or the carried aircraft.
The bomber releases now alternate or repeat as declared. These
four changes restored six trials. In d01 the two charges first
differed on beat 80 after launch. The [submarine target](../changes/2026-12-27-flight-weapons.md#submerged-target)
restored the last 108 states, including the 59 beats after the first
death effect differed. No change to damage or homing was necessary.

The selector check fell from 128 unresolved pairs to 107. Twenty
are absent on both sides, including `Right_Turret01_Barrel03`.
Keep that absence. Only five level-zero models changed. Prior
[visual limitations](sim-38.md#visual-scope) persist.

## Regression results

* On the [T82 startup and combat cases](../reference/fixtures/T82/regression-findings.md)
  the sim-40 and sim-41 installed readers matched the archived
  ordinary reference on 3,659 states and views, 54,995 ordered
  entries and 88 checks. Use the original T24 clean fields, archived
  recordings, pinned scripts and caps. These cases do not test an
  observed aft aircraft.
* The 24 earlier combat and cargo cases retained 6,018 equal live
  states, 73,443 entries and 133 checks against the admitted sim-40
  streams. All six hold-fire controls also preserved their live streams.
  Output beyond the cap can differ.

## Ordinary replay test

Use [T114](../reference/fixtures/T114/method.md) in order 1, 1, 2, 4,
3, 3, 4, 2. An initial run stopped on a sim-40 file count.
Check the actual read paths instead. Expect UES0203 on final1,
UAA0310 and XAA0306 on final2, URA0204 on final3 and XSA0204
on final4. Both runs retained the sim-40 totals of 80, 42, 95
and zero differing entries respectively, or 217 of 60,092. Only
final4 matches throughout. The earliest difference remains on
final3 at beat 12. Run 3 emitted one extra shutdown packet.
This benchmark and the focused tests do not establish complete
match or service compatibility.
