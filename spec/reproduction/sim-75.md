# Sim-75 · Moving targets and weapon mounts

T07 matches through its reference end at beat 6,427 on Relay
Plain. T03 first differs at 7,702 on a private stock field.
The four short recordings, 229 AI recordings and earlier combat
and transport scores hold. Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-75 -LocalLauncher -Output 'out\Range Lab'
.\build.ps1 -Edition sim-75 -LocalLauncher -Output 'out\Range Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-75 'out/Range Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [ten changes](sim-75-changes.tsv)
after [sim-74](sim-74.md). Replace eight models and two walks.

Two [independent builds](editions.md) reproduced all 6,327 files
(2,669,188,501 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-74 checker rejected
the new UEA0102 model. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `c36d56bdea4215349982484fd79c2b9c8938e10227af35a41c1f9be6cb1e1938` |
| Local | `00ca0a0c9ab8b4d20210e81f25b863ce5394efa8b5f7fadd0ee30d6a7a89c92a` |
| Native | `b90cd22bd5599791d544d111980771658e416552c64d36495d11c89a64105f0c` |
| Independent | `f565f414359ab33f09d57b42394c72dede4f1535353493198c0fbe995f6bdcfc` |

## Target selection and launch

Use the [measured target and firing paths](../changes/2026-12-28-weapon-targets.md).
The two opposing commanders now aim at moving points on each
other. Both retain their earlier gun controls. The UEF commander
keeps six possible targets and the Cybran commander seven.
Inputs for the head alone moved T07's first difference from
3,278 to 3,339. The left arm and leg also affect later aim.
The [tests](../../tests/target-points.test.mjs) cover ordered
targets, distinct final phases and clearance. The independent
UEF soles sit .010 and .017 world units higher at rest so they
clear the ground over the whole walk.

Six detail-zero models supply the remaining static launches.
The [model tests](../../tests/ordnance.test.mjs) check both
writers, signed resting frames, skin weights, lower details
and all 40 measured shots. One early UEL0202 trial left its
transport controls in place of the measured gun controls.
T03 remained identical to the preceding trial at every step.
Applying the complete layout recovered both shell origins.

## Ordinary replay test

Run [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2 without observers. Only final1 and
final3 read changed files, eight and two respectively. On
both visits the full set matches all 60,092 ordered entries,
244 states, 244 views and eight checks through beat 60. All
5,334 registrations agree on every launch. Visit 5 delivered
two extra shutdown packets repeating the frozen final view.

The first attempt stopped on a file-order assertion before
scoring. The expected list grouped models before actions.
The installed manifest sorts by full path. Sorting the expected
paths the same way and retaining the exact file check allowed
the full rerun. No installed file changed.

All 94 combat comparisons retain their scores, with 78 complete
matches. All eleven aiming and hold-fire controls and both
light-walker controls match. The [transport and construction
comparison](sim-59.md#pickup-and-release) retains 31 of 42
rides and both structures.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched all
229 recordings, 18,113 states and 578 scheduled checks. All
229 runs read at least one changed file. Each longer replay
also matched all 5,334 registration rows.

The table gives the first differing state and first differing
scheduled check. The intermediate trials used temporary file
overrides on sim-74. Each row adds to the previous one.

| Inputs | T03 state | T03 check | T07 state | T07 check |
| --- | ---: | ---: | ---: | ---: |
| Sim-74 | 3,356 | 3,450 | 3,278 | 3,300 |
| Commander heads | 3,356 | 3,450 | 3,339 | 3,350 |
| Complete commander target paths | 3,356 | 3,450 | 4,154 | 4,900 |
| UEA0102 | 3,357 | 3,450 | 4,861 | 4,900 |
| UEL0104 | 5,125 | 5,150 | 4,861 | 4,900 |
| UEL0103 | 5,125 | 5,150 | None | None |
| UEB2101 and UEB2104 | 6,386 | 6,400 | None | None |
| Sim-75 including UEL0202 and sole adjustments | 7,702 | 8,400 | None | None |

[T07](../reference/fixtures/T07/samples.tsv) uses the independent
Relay Plain field. All 6,428 reference states and 129 checks
match. The reader reported game end at beat 6,427 and no desyncs.
It delivered two additional rows after game end. It also reported
107 warnings. The replay did not read the heavy tank model.

[T03](../reference/fixtures/T03/samples.tsv) requires a private
SCMP_012 field. It delivered 9,390 states and 188 checks.
Of these, 1,048 states and 20 checks differ. Another 1,426 states
and 29 checks are missing. Game end occurred at 9,387, before
the expected beat 10,815. The first differing pair of shots
comes from UEL0203. The first missed scheduled check follows an
early UEA0104 shot.

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. T07 tests a single reference recording on a shared
field. It does not demonstrate lobby interoperability or
general replay compatibility.
