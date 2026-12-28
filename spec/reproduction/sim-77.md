# Sim-77 · Strategic missiles and experimental construction

All four strategic launches and four field builds agree with
FAF 3840 through their test limits. The changes recover 800
states and 15 scheduled checks. The previous combat, transport
and long replay results hold. Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-77 -LocalLauncher -Output 'out\Silo Lab'
.\build.ps1 -Edition sim-77 -LocalLauncher -Output 'out\Silo Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-77 'out/Silo Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory. Start `Maps.cmd` after verification.
Keep earlier installations for their recordings. The default
remains sim-32. Apply the [12 changes](sim-77-changes.tsv)
after [sim-76](sim-76.md). Replace four models and one opening.
Add seven actions.

Two [independent builds](editions.md) reproduced all 6,334 files
(2,670,147,357 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent installation. The sim-76 checker rejected
the new UAB2305 launch action. The generated files agreed with the ordinary
installation. Both supported shells passed the native and local
launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `23424127d5e308c2653d91760e67d54d6a9c31627f63bf6c1823bf66a4f71740` |
| Local | `39c87a5431d45078be7bf36c6ccf2e075c0e79ec9f4760a71496c4b4e4e5bc51` |
| Native | `67cf64717e742c75453b269ae5e4dd29ebbb32ff009bc8468f9f84a6cc398708` |
| Independent | `f665a38657673e460ae38c473131e07c40da8b35b4badd49e712f44bcf8c5969` |

## Launch and activation

Follow the [action and control requirements](../changes/2026-12-28-activation.md).
Four silo models place the projectile exit on the active path.
UAB2305 composes construction with the later opening of its launch
mechanism. UEB2305 now holds the first missile until beat 35.
URB2305 and XSB2305 can resolve their projectile selectors.
The [launch trials](../reference/fixtures/T217/method.md) grant
one round per building. They do not exercise missile production.

| Unit | First unequal beat on sim-76 | Reference shot beat | States recovered |
| --- | ---: | ---: | ---: |
| UEB2305 | 8 | 35 | 213 |
| UAB2305 | 285 | 285 | 136 |
| URB2305 | 75 | 75 | 146 |
| XSB2305 | 92 | 92 | 129 |

In the [field builds](../reference/fixtures/T218/method.md) the
URL0402 and UAL0401 beams first differed at beat 62. They regain
73 and 54 states. The XRL0403 wake restores 49 states starting
at 74 without changing a single scheduled check. The XSL0401
build already agreed. Its declared activation was never read.

The [model and timing tests](../../tests/activation.test.mjs) check
both writers. The [146 samples](../v2/data/deployment.tsv) match
world position and signed forward at 21 launcher observations
and 125 beam observations. These vectors do not establish roll.
The engine controls ammunition, cooling, beam effects, selection
and the starting time of each action.

## Ordinary replay test

Run [T114](../reference/fixtures/T114/method.md) in order
1, 1, 2, 4, 3, 3, 4, 2 without observers. The four recordings
read one, two, one and one changed inputs respectively.
Both passes matched all 60,092 ordered entries, 244 states,
244 views and eight checks through beat 60. All 5,334 registrations
and all required shutdown views agreed. One reader delivered two
extra shutdown views.

Compare the same [combat](sim-71.md#ordinary-replay-test)
and [transport](sim-59.md#pickup-and-release) windows and the
eight trials above. All live states, checks, views and ordered
entries agree. Counts exclude later replay padding. The two
light passengers belong to the 42 rides.

| Recordings | Exact before | Exact now | States and views each | Checks | Ordered entries |
| --- | ---: | ---: | ---: | ---: | ---: |
| Combat | 94 | 94 | 26,854 | 599 | 328,369 |
| Transport | 42 | 42 | 17,682 | 378 | 152,675 |
| Construction | 2 | 2 | 842 | 18 | 9,300 |
| Launch | 0 | 4 | 1,084 | 24 | 8,555 |
| Experimental builds | 1 | 4 | 1,284 | 28 | 12,424 |

All eleven aiming and hold-fire controls agree.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched all
229 recordings, 18,113 states and 578 scheduled checks. No
recording in that sweep read a changed file. Both longer games
matched the 5,334 registration rows, every reference state and
all scheduled checks. Neither read a changed file. Each reader
reported zero desyncs and two additional states after game end.

| Recording | Map | Game end | States | Checks | Warnings |
| --- | --- | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv) | Private SCMP_012 | 10,815 | 10,816 | 217 | 45 |
| [T07](../reference/fixtures/T07/samples.tsv) | Independent Relay Plain | 6,427 | 6,428 | 129 | 107 |

The [earlier paired trial](sim-76.md#longer-runs) isolates the
two changes that restored T03. Split tree children still differ
on a separate synthetic field. Independent stock map coverage,
ordinary FAF lobby hosting and joining, and replay exchange with
unmodified clients remain open.
