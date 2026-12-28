# Sim-58 · Air transport controls

Twelve of twelve rides match through release, up from four.
The new controls recover 3,725 entries and 63 checks. The
[ordinary replay test](#ordinary-replay-test) still has 217
differing entries. Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-58 -LocalLauncher -Output 'out\Air Transport'
.\build.ps1 -Edition sim-58 -LocalLauncher -Output 'out\Air Transport' -Verify
node spec/inventory/check-generated.mjs --edition sim-58 'out/Air Transport/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [five replacements](sim-58-changes.tsv)
after [sim-57](sim-57.md). The changes cover three generated
models and two actions on a fourth carrier.

Two [independent builds](editions.md) reproduced all 6,325 files
(2,669,379,601 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-57 checker rejected
the UAA0107 model. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `e5f5e10dfe83ced787e8e2741a9f9da1849a720f315236949d7b90fa3a60b752` |
| Local | `6811b12125698848eaee1da17afc3f9ee3fa3b9c9cab63f19afeda83a81cd81f` |
| Native | `03d2261f29a3e5e1924c2d335d73932a703cbd6b03a8208f506dce258c86629a` |
| Independent | `2a7bc6b12a575a157fe2fdf3b99bc5d9bf3881692a9b289f7964c6933bb67cfa` |

## Carrier tests

Repeat the [carrier orders](../changes/2026-12-28-transport-hooks.md#verification)
with each aircraft in the [bay specification](../changes/2026-12-28-air-transport-bays.md)
and both unchanged controls. Compare to the [recordings](sim-58-recordings.tsv)
through beat 420. Each has 421 states, nine checks and 421 views.
XEA0306 has 4,099 ordered entries per ride. The others have 3,577.

The table counts differing entries in sim-57. Every entry now
matches. The observer confirmed one load, one release, empty
holds at the end and live passengers on Land. Adding the observer
preserved all four streams. URL0106 retains its fallback pickup.

| Aircraft | XRL0302 | URL0106 | Selected hook |
| --- | ---: | ---: | --- |
| UAA0104 | 0 | 0 | Right_Attachpoint01 |
| UAA0107 | 414 | 473 | Attachpoint_Small_01 |
| URA0107 | 389 | 369 | Attachpoint_sml_05 |
| XEA0306 | 0 | 0 | Attachpoint_Small28 |
| XSA0104 | 439 | 613 | Right_Attachpoint01 |
| XSA0107 | 599 | 429 | Left_Attachpoint02 |

Select XRL0302 first. Freeze all five files before the URL0106
rides. UAA0107, XSA0104 and XSA0107 first differ at beat 14 with
XRL0302. Each needs its hook layout in the model. URA0107 first
differs at 32. Keep its FAF model. The landing and takeoff actions
now hold both controls above the hook at their active offsets.
The [encoder tests](../../tests/transport-bays.test.mjs) also
check the landing leg and lower detail models.

The installed build repeats all twelve matches. Of 5,052 states
and 108 checks, 3,192 states and 63 checks changed from differing
to matching. All 43,968 entries agree. No previous match was lost.

## Ordinary replay test

Run [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2. Both passes agree on 59,875 of 60,092
entries. Final1 read none of the replacements. Final2 used
UAA0107. Final3 used both URA0107 actions. Final4 used the two
XSA models. The first three differ on 80, 42 and 95 entries
from beats 14, 13 and 12. Each misses check 50. Only final4
matches through the cap.

All [26 earlier rides](sim-57.md#ordinary-replay-test) retain
their results, including fourteen full matches. The eleven
aiming and hold-fire checks agree. The [combat recordings](sim-54.md#ordinary-replay-test)
retain 53 full matches out of 79.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.

None of the 229 recordings read a changed file.

Both longer recordings first differ at 62 and miss check 100.
Neither loaded a changed file. T03 still delivers 24 fewer
states than [sim-56](sim-57.md#longer-runs).

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 8,534 | 8,472 | 2,282 | 169 | 46 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 5,414 | 5,352 | 1,014 | 107 | 20 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
