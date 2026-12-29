# Sim-92 · Ground travel and water entry

All 216 live and ordered comparisons through T357 now agree. Thirteen
probes had differed on [sim-91](sim-91.md). In the separate T360 games,
five of six recordings still diverge. S53 first differs at state 6,216.

## Install

```powershell
.\build.ps1 -Edition sim-92 -LocalLauncher -Output 'out\Travel Lab'
.\build.ps1 -Edition sim-92 -LocalLauncher -Output 'out\Travel Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-92 'out/Travel Lab/content' --exclude-root field --exclude-root maps
```

Use an empty destination. The default remains sim-32. Apply the
[28 changes](sim-92-changes.tsv) after sim-91. Replace eight models
and 19 actions. Add XEL0209 AFold. The requirements describe
[contact points](../changes/2026-12-29-contact-corrections.md),
[travel controls](../changes/2026-12-29-travel-controls.md) and
[water entry](../changes/2026-12-29-water-fold.md). They account for
18 local rest changes and 123 sampled channels. Use the measured
parents and clock for each transition. Keep visual surfaces independent.

Both [assemblies](editions.md) reproduced 6,356 generated files and
2,678,028,493 bytes. With the [191 runtime inputs](../reference/runtime-inputs.tsv)
the independent kit has 6,547 files and 3,477,818,826 bytes. The
historical kit has 6,561 files and 3,478,006,094 bytes. Both supported
shells verified local and native launchers. The inventory accepted
1,437 models and 326 actions. The sim-91 check rejected UAL0001.

| Manifest | SHA-256 |
| --- | --- |
| Historical | `b0eb8fb10b8c2c1f3d10564b986a110f7fc8e1ff1c2d8f4e92ec647e279870d2` |
| Local | `d5e161c97858844ae861413562cb98d3cb07c89cddb82fee201e439a308f7d9a` |
| Native | `1876afd3a78924fda1b11e54fdc3bb0fb8412b67c2bc943cb6bd20c615496141` |
| Independent | `a6cba82bd80e7957090af1749c58d4b1f4bec2f43bf971a316c3d122bde2d693` |

## Paired mechanisms

Repeat the [paired tests](../../tools/differential/README.md) through
[T357](../reference/fixtures/T357/campaign.md) against the historical
manifest. Preserve the original jobs and seeds, including the
[T354 travel matrix](../reference/fixtures/T354/sim-92.tsv).
All 108 ordinary and probe pairs agree within each provider on live
streams and common markers. Across providers, the
[report](../reference/fixtures/T357/sim-92.json) covers 60,716 states,
60,716 views, 1,368 checks and 893,976 ordered entries.

| Comparison | Sim-91 | Sim-92 |
| --- | ---: | ---: |
| Live matches | 216 | 216 |
| Ordered event matches | 203 | 216 |
| Unequal point observations out of 174,442 | 60,164 | 0 |
| Strict matches through shutdown | 8 | 8 |

All 2,284 births and 943 contacts agree. Keep the 1,603 view and
16,439 entry tail rows separate from the live totals. Two expected
source reports are missing, `ride-late-p` at 350 and `shield-on-a` at
300. Do not infer an absent result from matching reader streams.

The static screen covers 675 IDs. The campaign exercises 242.
Of 6,133 applicable operations, 886 match within their measured scopes,
100 are blocked and 5,147 remain untested. The [T359 read supplement](../reference/fixtures/T359/observed.md)
brings the frozen read count to 333 distinct action paths, with 77
retained, 254 generated and two missing. Among these, 187 have an
unresolved timing or channel difference. A path read cannot identify
a particular user of a shared clip. The [mixed-provider check](../reference/fixtures/T359/method.md)
is structural. Keep the later T360 exposures separate.

## AI and replay results

Use the recorded setup for each bank. Match by recording digest,
since a repeated field label can have different settings or players.
T289, T358 and T360 use private stock field mounts.

| Readers | Games aligned | Matching live states | Matching checks or reports | Matching timed results |
| --- | ---: | ---: | ---: | ---: |
| [T246](../reference/fixtures/T246/sim-92.tsv) | 54/54 | 566,688 | 11,360 | 117 |
| [T288](../reference/fixtures/T288/sim-92.tsv) | 54/54 | 606,376 | 12,150 | 277 |
| [T289](../reference/fixtures/T289/sim-92.tsv) | 54/54 | 659,136 | 13,210 | 277 |
| [T358](../reference/fixtures/T358/installed.md) | 5/5 | 58,892 | 1,179 | 16 |
| [T360](../reference/fixtures/T360/installed.md) | 1/6 | 83,110 | 1,638 | 6 |

T246 includes 25 finishes and 29 input exhaustions. Historical writer
disagreements persist. T288 and T289 finish naturally, with strict
source coverage in 46 and 47 games respectively. T358 matches all 192
terminal counters. S16 has an extra report after termination. Both
readers show 44 script faults in this bank.

T360 retains the sim-91 failures. Of 121,528 live states, 25,412 differ
and 13,006 are missing. Of 2,433 stored reports, 536 differ and 259
have no computed counterpart. S10 includes a differing report for
14,600 computed by the reader through 14,601 without a corresponding
native desync. The engine reports 535 desyncs. Only 6 of 30 timed
results agree. Keep the five failures in the regression set.

The previous controls also agree on live comparisons. The 257 combat
runs cover 74,584 states, 1,654 checks and 887,213 ordered entries.
The 229 AI cases cover 18,113 states and 578 checks. T03, T04 and T07
match through 10,815, 550 and 6,427 respectively. T114 agrees in eight
runs on 488 states, 16 checks and 120,184 entries. All 59 air-transport
cases agree on 27,199 states, 590 checks and 468 markers. Nine probes
agree on 1,879 poses and 22 launches. Preserve the 42 transport cases
with view or entry tail differences.

The [field inventory](../reference/fixtures/T353/findings.md) and
[acceptance criteria](../GOAL.md) still apply. Stock-field inputs,
live service play, reciprocal native replay exchange, full simulation
coverage and distribution review remain open.
