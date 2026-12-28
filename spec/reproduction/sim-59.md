# Sim-59 · Engineer pickup and build arm

Both UEL0208 rides now match, restoring 762 ordered entries and
16 checks. Both UEL0105 controls and two construction recordings
still agree. The [ordinary replay test](#ordinary-replay-test)
still has 217 differing entries. Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-59 -LocalLauncher -Output 'out\Field Engineer'
.\build.ps1 -Edition sim-59 -LocalLauncher -Output 'out\Field Engineer' -Verify
node spec/inventory/check-generated.mjs --edition sim-59 'out/Field Engineer/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [three replacements](sim-59-changes.tsv)
after [sim-58](sim-58.md). The changes cover the engineer model
and its build and water actions.

Two [independent builds](editions.md) reproduced all 6,325 files
(2,669,395,385 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-58 checker rejected
the UEL0208 build action. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `8284eae019e0bbfe4753c5cca04102156dd05aa099263ef673f1a3769600c534` |
| Local | `7f657d19e0666a7ddf745b63a1a55d6d7b212a84b19c8298e9a6f4f4c48bc594` |
| Native | `44137c00d3837ae737ce8b72ca0eea4c40c525966f14990fda74182324b7d96b` |
| Independent | `6fe46afac96b635d9fb9ca457088e3368dbf6ee52feee70a9dab334117390664` |

## Pickup and release

Follow the [carrier orders](../changes/2026-12-28-transport-hooks.md#verification)
on UEA0104 with one passenger at a time. Reserve UEA0107 until
the model and actions are fixed. The four [recordings](sim-59-recordings.tsv)
have 1,684 states and views, 36 checks and 14,308 entries in total.
Compare through beat 420. Both reference runs agreed inside
that window.

| Carrier | Passenger | Passenger slot | Carrier slot | Entries restored |
| --- | --- | ---: | ---: | ---: |
| UEA0104 | UEL0208 | 9 | 44 | 381 |
| UEA0104 | UEL0105 | 6 | 52 | 0 |
| UEA0107 | UEL0208 | 9 | 23 | 381 |
| UEA0107 | UEL0105 | 6 | 19 | 0 |

The old passenger model bound the socket directly to the root.
Its offset was wrong and the old build action moved only the
two covers. The [replacement](../changes/2026-12-28-engineer-controls.md)
keeps a small negative root height at rest. The build action holds
the active root at zero. The water action was absent on these rides.
The [tests](../../tests/engineer-arm.test.mjs) check both encoders,
the passive socket, the beam separation and the covers.

On sim-57 neither the model nor the build action alone recovered
the UEA0104 ride. Each still differed on 381 states from beat 40.
Together they recovered all 381. The result repeated with the
full change on both sim-57 and sim-58, then on the installed
sim-59 build. The reserved carrier also matches. No previously
matching entry was lost. A separate observer confirmed pickup,
travel and release for all four rides. These controlled pairings
do not identify the passenger of each hook in T03.

## Building on two surfaces

Use the same field and seed. Keep the two starting commanders on
hold fire. After five ticks create a completed UEL0208 for army 1
with identity orientation. Set hold fire. After five more ticks
issue one mobile build order for UEB2104. Keep the trial running
through beat 420. Coordinates are world XYZ.

| Layer | Engineer | Build site | Actions read |
| --- | --- | --- | --- |
| Land | 112, 16, 84 | 112.5, 16, 88.5 | aopen |
| Water | 112, 12, 156 | 112.5, 12, 160.5 | aopen, awheels |

The first water attempt started on land. The engineer did not
reach the site and construction never began. The water recording
starts directly on Water. Shoreline crossing remains untested.

Both builds match before and after the replacement on all 421
states, nine checks, 421 views and 4,650 entries per recording.
In separate observed runs both attempts to attach a construction
beam succeeded, one per muzzle. The observer counted 151 building
samples, 146 with the target in focus and 144 with work in progress
out of 410 samples on each surface. One structure completed in each
case. The observer left the four comparison streams unchanged.
These checks establish construction and beam creation. They do
not establish the exact path of each beam tip.

## Ordinary replay test

Run [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. An initial run stopped on an obsolete
file expectation. The repeat used the sim-58 access records to
check the new inputs. Only final1 reads the
model and build action. No case reads the water action.

Both full passes agree on 59,875 of 60,092 entries. The first
three recordings differ on 80, 42 and 95 entries from beats
14, 13 and 12. Each misses check 50. Only final4 matches
through the cap. The second pass delivered two extra views
after the cap on final3 and one on final2.

All [38 earlier rides](sim-58.md#ordinary-replay-test) retain
their results, including 26 full matches. The eleven aiming and
hold-fire controls match. The [combat recordings](sim-54.md#ordinary-replay-test)
retain 53 full matches out of 79.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.
No recording in the sweep read a replacement.

Both longer recordings first differ at 62 and miss check 100.
T07 read no replacement. T03 used the model and build action.
Compared with sim-58 it changed 1,556 states from beat 6,978
and 31 checks from 7,000. All 5,334 registrations still agree.
The installed run matched the pilot on every state and check.
These changes recovered no additional reference matches or
missing states. T03 still delivers 24 fewer states than
[sim-56](sim-57.md#longer-runs).

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 8,534 | 8,472 | 2,282 | 169 | 46 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 5,414 | 5,352 | 1,014 | 107 | 20 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
