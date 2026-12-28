# Sim-64 · XRL0403 support

The moving attack now destroys its target at beat 138. All
five checks agree. Differing states fell from 121 to 28.
The first difference moved one beat earlier to 55. Use this
edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-64 -LocalLauncher -Output 'out\Diagonal Support'
.\build.ps1 -Edition sim-64 -LocalLauncher -Output 'out\Diagonal Support' -Verify
node spec/inventory/check-generated.mjs --edition sim-64 'out/Diagonal Support/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [one replacement](sim-64-changes.tsv)
after [sim-63](sim-63.md). Only the XRL0403 walk changes.

Two [independent builds](editions.md) reproduced all 6,325 files
(2,669,485,765 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-63 checker rejected
the new walk. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `8195a5cd5d08e3b1707303b9cbffcb28b776740fb299c9dc211f7a134b9aab18` |
| Local | `d700e5a88f1a19b8e317cfb8d0c3bd9334395ff1caed1a3cffa777945f440f4e` |
| Native | `a305f6cff38429d3aab46fa63dc74c968e5a7107535badb9a0449635fc95173f` |
| Independent | `7dc6a634cb0ff6c09c6334380a6f3821f8ffd8a11522a2b5d4bf2e7fcb0c97c4` |

## Diagonal support

Use [the independent support motion](../changes/2026-12-28-diagonal-support.md)
and the [six combat tests](sim-51.md). Only `mantiswalk` reads
the changed walk. Compare through beat 220, inclusive. Inspect
child creation separately from the weapon's own projectile.
The engine uses a change in yaw to start the tracking sound.

| Measure on approach | Reference | Sim-63 | Sim-64 |
| --- | ---: | ---: | ---: |
| Contacts on feet 3, 6, 9, 12 | 3, 2, 2, 3 | 3, 2, 2, 3 | 3, 2, 2, 3 |
| Tracking starts | 7 | 6 | 8 |
| Volley count | 5 | 5 | 5 |
| Target absent from | 138 | 144 | 138 |
| Matching states | 221 | 100 | 193 |
| Matching checks | 5 | 2 | 5 |
| Live entries emitted | 2,813 | 2,692 | 2,818 |
| Ordered matches | 2,813 | 1,948 | 2,675 |

The counter on the pilot left all 221 states, five checks,
221 views and 2,818 live entries unchanged. The three other
XRL0403 attacks and the close DRL0204 attack remain exact.
The moving DRL0204 still differs on 16 states.

The first two XRL0403 volleys still differ during flight. All
twenty projectile removals agree. The target now disappears
six beats earlier. Every state from beat 133 now matches. Compare
by position inside each beat. The new motion gains 748 matches
and loses 21. Matching by key alone gains 537 and loses eight.

One tracking loop lasts too long after acquisition. The right
gun fails to restart at 57. Both guns start a loop at 78 after
the unit stops. These two extra events displace later child
identifiers. The remaining differing beats are 55–59, 66–75,
78–87 and 130–132. The six-beat delay and check failures are
gone, but the run still has 138 unmatched reference entries.

The average height and sideways reach of every foot pass the
[existing limits](../../tests/cybran-walkers.test.mjs). The
lateral shift follows left-minus-right extension at the front
and opposes it at the rear. The horizontal speed deviations at
16, 20 and 42 are .05330, .05330 and .04503. A separate spring
design brought them within .003 of all three reference values
but added another unmatched live entry. Keep the simpler drive.

## Ordinary replay test

Follow [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. Only final3 reads the new walk.
Both passes reproduce sim-63 through the comparison window.

During the first attempt final4 delivered 73 views, below
the reader's shutdown requirement. All 73 states, both checks
and the shared views and entries agreed. The complete repeat
passed. The two final3 runs delivered one and five extra copies
of their last view. Exclude post-cap copies from the score.

The four recordings match 59,875 of 60,092 ordered entries.
The first three differ on 80, 42 and 95 entries from beats
14, 13 and 12. Each misses check 50. Only final4 agrees
throughout.

The [transport and construction tests](sim-59.md#pickup-and-release)
retain 30 matches on 42 rides and both completed structures.
All eleven aiming and hold-fire controls and 53 of the 79
[combat recordings](sim-54.md#ordinary-replay-test) still agree.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.

Neither longer game reads a changed file. T03 and T07 retain
every state, check and registration from sim-63. Both still
differ at 62, miss check 100 and reach game over early.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 7,918 | 7,856 | 2,898 | 157 | 58 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 4,086 | 4,024 | 2,342 | 80 | 47 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
