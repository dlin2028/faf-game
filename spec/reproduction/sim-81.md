# Sim-81 · Ten weapon recordings agree

The installed edition recovers 1,416 differing states and
33 failed checks. Both long games still agree through game end.
Use this edition for private comparisons.

## Install

```powershell
.\build.ps1 -Edition sim-81 -LocalLauncher -Output 'out\Volley Lab'
.\build.ps1 -Edition sim-81 -LocalLauncher -Output 'out\Volley Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-81 'out/Volley Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [12 changes](sim-81-changes.tsv)
after [sim-80](sim-80.md). Replace nine detail-zero models and
the UEB2108 opening. Add two opening actions.

Two [independent builds](editions.md) reproduced all 6,341 files
(2,670,351,493 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-80 checker rejected
the additional UAB2108 opening. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `9fb06b6b9bca11a13cc688d89afe8e57b6a6189c03c01d994ae37987f8beb334` |
| Local | `c6e9b8b0c2ec5eba36f93c905746942b90972e8f63015ffcca0a2174388ea4ae` |
| Native | `08fd12ec481798f8ef347021032aac349f878f5069f55d3799ac37d6ba4ed5c4` |
| Independent | `8bc25d7e42b93a915ee46887e518a2b65ad0ec18f7c47aad2ce4c308c992eab7` |

## Weapon paths

Follow the [firing requirements](../changes/2026-12-28-weapon-paths.md).
The tactical racks used different starting frames or opening
positions. Two stationary guns and three moving units also
used different paths from the hull to the muzzle. The existing
engine handles aim, recoil, targeting, spread and flight.

Compare each ordinary recording in its original window. Check
the [seven tactical shots](../reference/fixtures/T224/method.md),
[stationary batteries](../reference/fixtures/T225/method.md)
and [moving fire](../reference/fixtures/T226/method.md) separately.
The 90 positive launches provide direct tests of the controls.

| Trial | First sim-80 difference | Unequal states before | Failed checks before | Unequal states and checks now |
| --- | ---: | ---: | ---: | ---: |
| T224 | 33 | 865 | 19 | 0 |
| T225 | 11 | 165 | 5 | 0 |
| T226 | 30 | 386 | 9 | 0 |

Run the [ordered audit](../reference/fixtures/T223/method.md)
on this installation. Named paths matching the reference rise
from 530 to 549 of 701. The other 152 span 82 models. Six have
a binding difference, 27 a parent difference and 119 a local
difference. Two numeric root paths also differ. T16 now has
34 differences across 16 units, down from 41 across 21.

Eighteen additional contacts on this installation all differ.
The earliest losses occur on UES0203 and URS0203 at beat 10.
UEB2204 passes every scheduled check while 39 states differ.
Count those live failures separately from the structural survey.

## Ordinary replay test

Run the [T114 comparison](../reference/fixtures/T114/findings.md)
twice. Both passes match all 60,092 ordered entries, 244 states,
244 views and eight scheduled checks through beat 60. Together
the recordings read all nine changed models. All 5,334
registrations and required shutdown views agreed. The final2
reader returned one extra shutdown view.

Repeat the [sim-80 comparison](sim-80.md#ordinary-replay-test)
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

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched all
229 recordings, 18,113 states and 578 scheduled checks. Eight
recordings in that sweep read the changed UEB2301 model. Both longer games
matched the 5,334 registration rows, every reference state and
all scheduled checks. T03 read UEB2108. T07 read no
changed file. Each reader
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
