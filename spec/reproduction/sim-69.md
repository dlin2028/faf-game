# Sim-69 · Ground anti-air

Five of six new combat recordings match completely. The sixth
matches all checks and differs on four states. Use this
edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-69 -LocalLauncher -Output 'out\Ground Guns'
.\build.ps1 -Edition sim-69 -LocalLauncher -Output 'out\Ground Guns' -Verify
node spec/inventory/check-generated.mjs --edition sim-69 'out/Ground Guns/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [seven replacements](sim-69-changes.tsv)
after [sim-68](sim-68.md). Six models and one opening change.

Two [independent builds](editions.md) reproduced all 6,325 files
(2,669,381,029 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-68 checker rejected
the new UAB2304 opening. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `4f99a2fada70f203be728e053d5627a30bf2741a666892b36451330b43eb3445` |
| Local | `71e79d4c929acf6f31d285d52a0c7cde2ecbcc71abf3ad47cf2cb2b8ee3cf672` |
| Native | `b298295a14eec3742c35f8a37d6d82296000c0f21f35e43edb1e1614106fcaeb` |
| Independent | `a2b96494cf3e926a24643fe2f9bcd271940ab350a0885ced59c040ee1c65ca1c` |

## Ground anti-air

Repeat the [six firing tests](../changes/2026-12-28-ground-anti-air.md)
through beat 220 with the unmodified aircraft. Both ordinary
and observed reference playbacks agree over the live windows.
All six guns fired. The pilots used the sim-67 installation.
The sim-68 change affects only URL0402's fall, which none of
these recordings reads.

| Case | Gun | Differing states before | Now | Matching entries before | Now | Reference |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| arbor | URB2204 | 203 | 0 | 508 | 2,107 | 2,107 |
| battery | URB2304 | 209 | 0 | 527 | 1,801 | 1,801 |
| trail | URL0205 | 209 | 0 | 679 | 1,912 | 1,912 |
| halo | UAB2304 | 201 | 4 | 883 | 1,767 | 1,771 |
| shard | XSB2204 | 203 | 0 | 730 | 2,087 | 2,087 |
| sentry | XSB2304 | 198 | 0 | 882 | 1,839 | 1,839 |
| Total | | 1,223 | 4 | 4,209 | 11,513 | 11,517 |

Entry order is local to each beat. The new files recover
1,219 of 1,326 states, as many views, 24 checks and 7,304
ordered matches. All 30 scheduled checks agree. Only the
UAB2304 missile, entity `10000000` in hex, still differs
at beats 12–15. Birth and removal timing agree.

The [firing paths](../inventory/air-defense.json) correct
44 controls across six models. The [gap report](../inventory/attachments.md)
now lists 29 unresolved names that exist on the reference
models, down from 48. Preserve all 20 confirmed absences.
The firing controller selects the exits. A shared support can
serve several racks. URB2204, URL0205 and UAB2304 use
exits in a different order from their slot numbers.

With the model changes alone five recordings already agree.
The Aeon gun still misses check 50 and differs on 63 states.
Its former opening moved only a panel. The new action raises
the pedestal and counter-rotates the barrel. The first design
reduced the state differences to four. Giving the two hinges
equal durations brought barrel pitch deviation from 13.484
to 13.769 degrees, retaining every result. Adding the new
hulls and sliding guides also preserved those results.

The [ground weapon tests](../../tests/ground-anti-air.test.mjs)
check both writers, slot ownership, declarations, firing order,
clearance and guide contact during opening.

## Ordinary replay test

Follow [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. The first recording reads none of
the seven files. The second reads the Aeon launcher and its
opening, the third the three Cybran models and the fourth
both Seraphim guns. Both passes reproduce sim-68 through the
comparison window.

The four recordings match 59,875 of 60,092 ordered entries.
The first three differ on 80, 42 and 95 entries from beats
14, 13 and 12. Each misses check 50. Only final4 agrees
throughout.

The [transport and construction tests](sim-59.md#pickup-and-release)
match 31 of 42 rides and both completed structures.
All eleven aiming and hold-fire controls still agree.
The [prior combat set](sim-54.md#ordinary-replay-test)
retains its 53 full matches in 79 recordings. Including the
six above brings the total to 58 of 85.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.

Neither longer game reads a changed file. T03 and T07 retain
every state, check and registration from sim-68. Both still
differ at 62, miss check 100 and reach game over early.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 7,918 | 7,856 | 2,898 | 157 | 58 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 4,086 | 4,024 | 2,342 | 80 | 47 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
