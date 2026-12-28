# Sim-57 · UEA0104 transport bay

Both UEA0104 recording tests now agree through release.
Changing the hook hierarchy and activating the fixed takeoff
offset restored 763 entries and 16 scheduled checks.
Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-57 -LocalLauncher -Output 'out\Carrier Play'
.\build.ps1 -Edition sim-57 -LocalLauncher -Output 'out\Carrier Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-57 'out/Carrier Play/content' --exclude-root field --exclude-root maps
```

Pick a new directory. Launch `Maps.cmd` after verification.
Keep older installations with their recordings. The default
remains sim-32. Apply the
[two replacements](sim-57-changes.tsv) after [sim-56](sim-56.md).
The model supplies the transport bay. The takeoff
action holds its active height.

Two [independent builds](editions.md) reproduced all 6,325 files
(2,669,363,313 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent check. The sim-56 checker rejected the
replacement UEA0104 action. The generated files agreed with the
ordinary installation. Both supported shells passed the native
and local launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `aaff64ab51cda21eaf133569a7c35cae2b1a0c0458e4c9c18bab82259f2d4b12` |
| Local | `9ada99b56682b77991f6d74b7b759261870f53b4c90bcdaa6e0c87c7d750abb9` |
| Native | `757f90639dde166f6e1422e587a42272a36611520bc2a88cb1845c943fa49bb8` |
| Independent | `754491feced98ff8dbbb64ef514eaf24e2091a6da48568abf153b5788b6657be` |

## Carrier tests

Use the [carrier orders](../changes/2026-12-28-transport-hooks.md#verification)
and [recording identities](sim-57-recordings.tsv). Repeated
reference captures agreed through beat 420. Compare only that
window. The two rides have 842 states, 842 views, 18 checks
and 7,154 ordered entries in total.

The sim-56 model had the right hook name at slot 52. Its
parent was the root. The existing action moved four engines
but left the root at rest. The [specified path](../changes/2026-12-28-transport-hooks.md#placement)
has two more parents. The action also lifts the root by
approximately .592 world units.

### Separate changes

Run the XRL0302 case with each set of inputs over the same
base installation. The passenger unit update at beat 256
agreed with either change alone. Both are needed to match
the passenger entity from beat 41 onward.

| XRL0302 inputs | Differing entries | Differing states | Missed checks |
| --- | ---: | ---: | ---: |
| Previous model and action | 381 | 380 | 8 |
| Replacement model only | 380 | 380 | 8 |
| Replacement action only | 380 | 380 | 8 |
| Both replacements | 0 | 0 | 0 |

The first comparison used sim-55. The complete fix and the
baseline gave the same results on sim-56. Keep the [engine
movement](../../tests/transport-bay.test.mjs) and lower-detail
model unchanged.

### Independent confirmation

Freeze both files before trying URL0106. Its fallback pickup
previously differed on 382 entries from beat 40, with 381
differing states and eight missed checks. All now agree.
The ordinary installed tests repeated both matches. Neither
lost any previously matching entry. A separate observer
confirmed a single pickup, travel on slot 52 and one release.
Both passengers arrived alive on Land. Running with and
without the observer preserved all four comparison streams.

## Ordinary replay test

Both [T114](../reference/fixtures/T114/method.md) passes used
the two replacements on final1. The other three recordings
read neither file. Play in order 1, 1, 2, 4, 3, 3, 4, 2.
Both passes retained 59,875 of 60,092 entries. The first
three recordings differ on 80, 42 and 95 entries from beats
14, 13 and 12. Each misses check 50. Only final4 agrees
through the cap.

All [24 earlier rides](sim-56.md#ordinary-replay-test) kept
their previous results, including twelve full matches. The eleven
aiming and hold-fire checks agree. The [combat recordings](sim-54.md#ordinary-replay-test)
retained 53 full matches out of 79.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.

None of these 229 settings tests loaded a changed file.

Both longer recordings first differ at 62 and miss check 100.
T07 read neither replacement. T03 read both. It delivered
24 fewer states and one fewer check than sim-56. Both builds
match 62 states and two checks, so the smaller number of
differing states in T03 reflects lost coverage.

Play T03 twice on each build. Both runs within each build
had identical states, checks and registration. Between builds
the first state change was at beat 7,422. The first changed
check was at 7,450. No registration changed.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 8,534 | 8,472 | 2,282 | 169 | 46 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 5,414 | 5,352 | 1,014 | 107 | 20 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
