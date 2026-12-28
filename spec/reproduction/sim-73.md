# Sim-73 · UEF vehicle weapons

The scout and tank fixes extend the matching portions of two
long games. Both games still end early. The short replay, combat,
transport and AI scores hold. Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-73 -LocalLauncher -Output 'out\Convoy Lab'
.\build.ps1 -Edition sim-73 -LocalLauncher -Output 'out\Convoy Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-73 'out/Convoy Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [two changes](sim-73-changes.tsv)
after [sim-72](sim-72.md). Replace only the two detail-zero models.

Two [independent builds](editions.md) reproduced all 6,327 files
(2,669,253,065 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-72 checker rejected
the new UEL0101 model. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `796a41ea3b680a963073b73304507e4a51625e3794e360752625eb60d521c2ae` |
| Local | `51848b3537d8e19fa7a4eb7a9ecb553ef790a11a05581017a87069e5ef3c695b` |
| Native | `7b366a1d0bebbb9813cfcbcce26b2a02945561d55335fcc816bdbd97a59482a8` |
| Independent | `beca2b3b8fa4b9a0d4e72ccc0c48f3a6e501335f0b702888a346266b517f9fe7` |

## Two weapon mounts

Use the [vehicle controls](../changes/2026-12-28-vehicle-mounts.md)
for UEL0101 and UEL0201. Both models retain six slots. Each gun
uses the measured pivots and launch frame. The tank slider now
moves along the measured local axis. Aim, recoil and firing remain
under engine control. Neither test route loaded a vehicle walk.

The [tests](../../tests/vehicle-mounts.test.mjs) check both model
writers, signed local frames, seven projectile origins, eight recoil
samples and clearance. Both games read both changed files. The first
unequal shot in each game now comes from URL0106.

## Ordinary replay test

Run [T114](../reference/fixtures/T114/method.md) twice without
observers in the order 1, 1, 2, 4, 3, 3, 4, 2. Only final1 reads
the two changed models. All four recordings match through beat
60 on both visits in the completed series. Each pass covers
60,092 ordered entries, 244 states, 244 views and eight scheduled
checks. Each launch also matches all 5,334 registration rows.
The first two visits each have two extra shutdown packets
repeating the last frozen view.

An earlier series failed its view count on the eighth visit.
That final2 run delivered 73 of 74 expected views. All common
views, 18,590 entries, 73 states, two checks and registrations
agreed. Keep that attempt separate. The passing series repeated
all eight launches with unchanged admission rules.

The combat comparison retains 65 exact matches in 94 recordings,
including all nine [Shoal checks](sim-71.md#waterline). All 11
aiming and hold-fire controls and both light-walker controls match.
The [transport and construction tests](sim-59.md#pickup-and-release)
retain 31 of 42 rides and both completed structures. The remaining
cases keep their earlier scores.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched all
229 recordings, 18,113 states and 578 scheduled checks. None
read the two changed models.

| Recording | Sim-72 first difference | With scout alone | With both vehicles | First unequal check |
| --- | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 1,378 | 2,056 | 2,499 | 2,500 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 1,108 | 1,726 | 1,958 | 2,000 |

The scout-only diagnostic used a temporary override. The tank
accounted for the next shot in both. Adding the tank extended
the matching state prefix again without recovering another
scheduled check. The installed package reproduced both combined
diagnostics, including all 5,334 registrations in each run.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| T03 | 8,582 | 4,905 | 2,234 | 99 | 45 |
| T07 | 5,386 | 2,591 | 1,042 | 51 | 21 |

Both games end early. T03 delivered 3,036 more states than
sim-72 and T07 delivered 780 fewer. Compare missing rows
separately from unequal shared rows.

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
