# Sim-82 · All 94 T16 firing signatures agree

This edition recovers 1,630 differing states and 32 failed
checks across 18 recordings. Both long games agree through
game end. Use this build for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-82 -LocalLauncher -Output 'out\Flight Lab'
.\build.ps1 -Edition sim-82 -LocalLauncher -Output 'out\Flight Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-82 'out/Flight Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [16 changes](sim-82-changes.tsv)
after [sim-81](sim-81.md). Replace 16 detail-zero models.
Five existing projectile models have newly confirmed reads.

Two [independent builds](editions.md) reproduced all 6,341 files
(2,670,351,493 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-81 checker rejected
the changed UAA0102 model. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `b8d170396b883175698c418c9046609276780531d3fd0425682c105f3535f07e` |
| Local | `f13f3ba6fde30e8eca6f00e253689eaee2f3bf74e77a71a0b006fce444cde767` |
| Native | `a05f14f24300edc77163f5ca24d07f2ad198d567442552d9b51d0e14025b4fe9` |
| Independent | `fedef35cdf9a0324a3c1d1ffdf21fe7b4529bc5703a67a914f78dec5e8623f4d` |

## Firing trials

Follow the [air, naval and ground controls](../changes/2026-12-28-air-sea-fire.md).
Use the existing aim and recoil controllers. The signed local
frames put the URS0103 rear turret on the measured side of
the turn. The two submarine models place their torpedo exits
under the root, independent of surface gun aim. The first
observed losses on both submarines were at beat 10.

| Trial | First sim-81 difference | Unequal states before | Failed checks before | Direct births |
| --- | ---: | ---: | ---: | ---: |
| [T228](../reference/fixtures/T228/method.md) | 46 | 494 | 13 | 163 |
| [T229](../reference/fixtures/T229/method.md) | 10 | 856 | 15 | 204 |
| [T230](../reference/fixtures/T230/method.md) | 64 | 241 | 4 | 17 |
| [T231](../reference/fixtures/T231/method.md) | 19 | 39 | 0 | 7 |

The installed comparison matches all 3,448 live states, 3,448
views, 78 checks and 38,156 ordered entries. The model tests
reproduce the observed position and forward direction for all
391 launches. UEB2204 illustrates why comparison between
scheduled checks matters.

Run the [weapon audit](../reference/fixtures/T223/method.md).
Named matches rise from 549 to 585 of 701. All 129 recorded
weapon creation signatures use matching paths, including the
94 from T16. Of 116 remaining differences across 66 models,
six involve binding, 23 ancestry and 87 local values. Two
numeric root paths also differ. Fourteen additional trials
on this edition found 12 failures. XSB2301 first differs
at beat 5 before the first beam activation.

## Ordinary replay test

Run the [T114 comparison](../reference/fixtures/T114/findings.md)
twice. Both passes match all 60,092 ordered entries, 244 states,
244 views and eight scheduled checks through beat 60. Together
the recordings read all 16 changed models. All 5,334
registrations and required shutdown views agreed. The final4
reader returned one extra shutdown view.

Repeat the [sim-81 comparison](sim-81.md#ordinary-replay-test)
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

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched all
229 recordings, 18,113 states and 578 scheduled checks. Eight
recordings in that sweep read the changed UEB2204 model. Both longer games
matched the 5,334 registration rows, every reference state and
all scheduled checks. T03 read UEA0103, URA0103 and XRA0105.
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
