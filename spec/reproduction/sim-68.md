# Sim-68 · URL0402 forward fall

The Cybran walker now recoils and slides over its front legs
on destruction. Check 100 matches again. Four more states
and a net 28 more ordered entries agree. Use this edition
for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-68 -LocalLauncher -Output 'out\Forward Fall'
.\build.ps1 -Edition sim-68 -LocalLauncher -Output 'out\Forward Fall' -Verify
node spec/inventory/check-generated.mjs --edition sim-68 'out/Forward Fall/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [one replacement](sim-68-changes.tsv)
after [sim-67](sim-67.md). Only the URL0402 fall changes.

Two [independent builds](editions.md) reproduced all 6,325 files
(2,669,485,765 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-67 checker rejected
the new URL0402 fall. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `b2b6f8ce75ec0fdc61e74b39d95f0c303deaf288f34b71d452ae774afbd2a5b7` |
| Local | `2c4d91577e0018acdeb7d3fd134632fc33901aec53362c39fc32bc4c0026227d` |
| Native | `073c743b4738be0a8264c176ed6d5b2c8ed39d28a6f2414889eca2b3c159a49f` |
| Independent | `158ef350a886d43e2391edf520836cb1595b4a512bfc0571ae4e45227d5ff4c2` |

## Destruction

The [plume origins](../changes/2026-12-28-plume-origins.md)
move with the chassis. Rotating a leg about its hip leaves
that launch point in place. Move the root, bend the legs
to follow the body and keep the socket fixed to it. The new
motion averages .0882, −.4646 and 1.67 world units of travel
on the three local axes. The minimum clearance exceeds .012
world units over poses and intervening quarter steps.

Repeat the [two destruction tests](../changes/2026-12-28-experimental-walkers.md#death-and-wreckage)
through beat 220. UAL0401 still agrees on all 221 states,
221 views, five checks and 3,343 ordered entries. URL0402
still starts to diverge at 23.

| URL0402 | Sim-67 | Sim-68 |
| --- | ---: | ---: |
| Differing states and views, each | 79 | 75 |
| Last differing beat | 101 | 97 |
| Differing checks | 50, 100 | 50 |
| Entries delivered | 2,567 | 2,561 |
| Ordered matches of 2,569 | 2,217 | 2,245 |

Ordering here uses the position within each beat. The change
gains 35 matches and loses seven. Ignoring order, the same
2,287 reference entries match. All four late plumes still
leave at different times.

| Slot | Reference removal | Sim-67 | Sim-68 |
| ---: | ---: | ---: | ---: |
| 7 | 97 | 94 | 95 |
| 9 | 91 | 89 | 90 |
| 4 | 96 | 91 | 94 |
| 29 | 93 | 101 | 90 |

The private effect observer reproduced both ordinary runs
through the comparison window. Each left one wreck. The
nearby UEB1301 falls from 9,000 health to 5,000 on the
Cybran test and to 1,000 on the Aeon test.

The [walker tests](../../tests/experimental-walkers.test.mjs)
check both falls, launch attachments, leg lengths and clearance.
Keep sim-67 for earlier recordings.

## Ordinary replay test

Follow [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. None reads the changed fall.
Both passes reproduce sim-67 through the comparison window.

The four recordings match 59,875 of 60,092 ordered entries.
The first three differ on 80, 42 and 95 entries from beats
14, 13 and 12. Each misses check 50. Only final4 agrees
throughout.

The [transport and construction tests](sim-59.md#pickup-and-release)
match 31 of 42 rides and both completed structures.
All eleven aiming and hold-fire controls and 53 of the 79
[combat recordings](sim-54.md#ordinary-replay-test) still agree.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.

Neither longer game reads a changed file. T03 and T07 retain
every state, check and registration from sim-67. Both still
differ at 62, miss check 100 and reach game over early.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 7,918 | 7,856 | 2,898 | 157 | 58 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 4,086 | 4,024 | 2,342 | 80 | 47 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
