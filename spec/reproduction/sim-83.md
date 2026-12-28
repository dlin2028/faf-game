# Sim-83 · Initial beam positions agree

The new controls restore 15 recordings, including two beam
cases that diverged at beat 5. Three controls stay exact.
Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-83 -LocalLauncher -Output 'out\Beam Lab'
.\build.ps1 -Edition sim-83 -LocalLauncher -Output 'out\Beam Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-83 'out/Beam Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [16 changes](sim-83-changes.tsv)
after [sim-82](sim-82.md). Replace 14 detail-zero models.
Add the UAB4201 opening and URA0401 landing.

Two [independent builds](editions.md) reproduced all 6,343 files
(2,670,462,509 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-82 checker rejected
the changed DAL0310 model. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `cbea51b26d68585921f336b440b6734131cb4b486f27684bc5f776792cd8f13a` |
| Local | `0f89cef05810cd169ab5d022e0e6257c9f399d89681530c4e0733455893869e5` |
| Native | `c8d4f0b68f070083ac1b35c69dcc4a0f5192464ba1bb91d345ada42b831feb7e` |
| Independent | `757f4952a1db3fb02a09d2f0ba6a4930cbca5c97ab1d219863f4c521ca017c37` |

## Early beam states and weapons

Follow the [firing and attachment requirements](../changes/2026-12-28-beams-and-bindings.md).
A beam can enter the state before its first firing callback.
On XSB2301, the old outlet differed at creation. On UAA0310,
the earlier center outlet rounded to the correct world
positions in the central contact. It missed all 312 observations
near the western edge. The new position matches both placements.

| Trial | First sim-82 difference | Unequal states before | Failed checks before |
| --- | ---: | ---: | ---: |
| [T232](../reference/fixtures/T232/method.md) | 9 | 304 | 6 |
| [T233](../reference/fixtures/T233/method.md) | 5 | 288 | 6 |
| [T234](../reference/fixtures/T234/method.md) | 14 | 225 | 4 |
| [T235](../reference/fixtures/T235/method.md) | 10 | 219 | 5 |
| [T236](../reference/fixtures/T236/method.md) | 5 | 216 | 4 |

The installed comparison recovers all 1,252 states and 25
checks. The [model tests](../../tests/beam-origins.test.mjs)
cover 209 projectile births and 170 impact callbacks. They
use the start-of-tick beam origin. No controller clock or
random draw is changed.

Run the [weapon audit](../reference/fixtures/T223/method.md).
617 of 701 named paths agree, up from 585. The 84 remaining
differences span 52 models. One concerns binding, 18 concern
parents and 65 concern local values. URL0306 receives firing
callbacks without creating a projectile. Its binding remains
open. Two numeric root paths still differ. All 129 recorded
projectile queries use matching paths.

Ten further artillery, missile and bomber contacts differ.
The earliest differences are on UEL0111 and UEL0304 at beat 9.

## Ordinary replay test

Run the [T114 comparison](../reference/fixtures/T114/findings.md)
twice. Both passes match all 60,092 ordered entries, 244 states,
244 views and eight scheduled checks through beat 60. Together
the recordings read all 14 changed models. All 5,334
registrations and required shutdown views agreed. One final4 and one
final2 reader returned three extra shutdown views each.

Repeat the [sim-82 comparison](sim-82.md#ordinary-replay-test)
over the same windows. The following counts exclude shutdown
padding. All eleven aiming and hold-fire controls also agree.

| Recordings | Exact | States and views each | Checks | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Combat | 94 | 26,854 | 599 | 328,369 |
| Transport | 42 | 17,682 | 378 | 152,675 |
| Construction | 2 | 842 | 18 | 9,300 |
| Launch | 4 | 1,084 | 24 | 8,555 |
| Experimental builds | 4 | 1,284 | 28 | 12,424 |
| Prop groups | 3 | 463 | 11 | 4,485 |
| Structure upgrades | 6 | 6,276 | 129 | 104,546 |
| Tactical launch | 4 | 1,084 | 24 | 8,499 |
| Stationary guns | 3 | 663 | 15 | 7,241 |
| Moving fire | 3 | 663 | 15 | 7,668 |
| Aircraft | 8 | 1,768 | 40 | 20,006 |
| Surface and air contacts | 7 | 1,017 | 23 | 11,067 |
| Seraphim guns | 2 | 442 | 10 | 5,119 |
| Alternating air defense | 1 | 221 | 5 | 1,964 |
| Aircraft guns | 3 | 333 | 9 | 6,847 |
| Beam and missile defense | 6 | 1,326 | 30 | 20,027 |
| Mobile guns and pointer | 5 | 805 | 20 | 8,896 |
| Naval launches | 3 | 493 | 11 | 7,086 |
| Western contact | 1 | 221 | 5 | 4,419 |

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched all
229 recordings, 18,113 states and 578 scheduled checks. No
recording in that sweep read a changed model. Both longer games
matched the 5,334 registration rows, every reference state and
all scheduled checks. T03 read UEB4201.
T07 read no changed file. Each reader
reported zero desyncs and two additional states after game end.

| Recording | Map | Game end | States | Checks | Warnings |
| --- | --- | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv) | Private SCMP_012 | 10,815 | 10,816 | 217 | 45 |
| [T07](../reference/fixtures/T07/samples.tsv) | Independent Relay Plain | 6,427 | 6,428 | 129 | 107 |

The [54 stock starts](sim-79.md#split-and-reclaim) were tested
on sim-79. The independent fields still differ from those stock
layouts. Full standalone stock
maps, ordinary FAF lobby hosting and joining, and exchanging
unmodified replays with ordinary clients remain open.
