# Sim-94 · Production, shields and destruction effects

All [404 paired jobs through T388](../reference/fixtures/T388/README.md)
agree on live states and ordered script observations. The installation
also completed the earlier S53 recording. Four of six
[additional stock-field games](../reference/fixtures/T387/installed.md)
match through the last army result. S50 and S09 first differ at
17,509 and 17,532 respectively.

## Reproduce the installation

```powershell
.\build.ps1 -Edition sim-94 -LocalLauncher -Output 'out\Production Lab'
.\build.ps1 -Edition sim-94 -LocalLauncher -Output 'out\Production Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-94 'out/Production Lab/content' --exclude-root field --exclude-root maps
```

Use a fresh directory and the [pinned packages](../reference/runtime-inputs.tsv).
The default remains sim-32. The [80 changed files](sim-94-changes.tsv)
replace 38 models and 40 actions and add two loaded actions,
UAB3102 AOpen and URB3202 AUpgrade. Apply the
[production and shield requirements](../changes/2026-12-29-production-shields.md)
to 316 rest inputs and 377 signed motion channels. Test with
`node --test tests/production-controls.test.mjs`.

Both [assembly paths](editions.md) generated identical content,
6,364 files and 2,687,772,993 bytes. The independent kit has
6,555 files and 3,487,563,326 bytes. The historical kit has
6,569 files and 3,487,750,594 bytes. Both launcher plans passed
under Windows PowerShell and PowerShell 7. The old sim-93 verifier
rejected UAB0304. An initial assembly exhausted free space. The
resumed verification checked complete files and both installations.

Stage the [forms overlay](../forms/editions.md#change-file) as
`changes.jsonl.gz` in the sim-94 input directory. The compressed
9,746,438 bytes expand to 55,559,802 bytes. Verify the decoded UTF-8
bytes including LF boundaries against [edition.json](../forms/sim-94/edition.json).
The second encoder reproduced 1,437 models and 334 actions.

| Manifest | SHA-256 |
| --- | --- |
| Historical | `4efaef2a2efb11ffc35c485b8a99cee17ce7b1f1fb159c805ff7023820dc3272` |
| Local | `3c83c93b04864f77ec1afc1ec9b7fe69c4485af00e1318afb95b9ee4953b81c5` |
| Native | `a8f5c879d8785bdcb6ebe994ec6b4a75f7bc5557336e363f4be9d6d8c2eb6664` |
| Independent | `9c00c447d210590a54ab6185d90862ebce0bd8f66adc696d8c8f3d5ef2b76203` |

## Differential tests

Run the [paired procedure](../../tools/differential/README.md)
using the historical manifest. Preserve the 202 ordinary and observed
pairs, including unchanged recordings for both providers. The first
production difference in the old edition was already visible at
state 5. All 16,166 unequal states and 320 native disagreements on
the 86 affected jobs cleared.

| Recorded jobs | Live and ordered | States | Checks | Entries |
| --- | ---: | ---: | ---: | ---: |
| [Through T357](../reference/fixtures/T357/sim-94.json) | 216/216 | 60,716 | 1,368 | 893,976 |
| [T374 water](../reference/fixtures/T374/sim-94.tsv) | 102/102 | 52,842 | 1,152 | 439,414 |
| [T388 production and shields](../reference/fixtures/T388/installed.tsv) | 86/86 | 72,086 | 1,526 | 1,487,342 |

Fourteen jobs also match the shutdown tails. The original recordings
lack three scheduled reports. Fresh repeats recovered all three
independently. Across 675 registrations the [coverage report](../reference/fixtures/T388/sim-94.json)
counts 324 exercised IDs, 1,212 matched operations, 100 blocked and
4,821 untested. In particular, a single waterline trial does not
exercise every alternate death action. Keep the separate
[airborne return experiment](../changes/2026-12-29-air-return.md)
outside the 404 jobs. In that experiment the hold control stays in
sync, and both return recordings first diverge at state 105.

## Uninstrumented readers

The last four sets below use private stock-field mounts.
T246 uses earlier recordings and fresh readers. Count an exhausted
recording separately from a natural ending. The stored packet count
may differ from the number of computed checks.

| Set | Aligned | Equal live states | Equal computed checks | Equal timed army results |
| --- | ---: | ---: | ---: | ---: |
| [T246](../reference/fixtures/T246/sim-94.tsv) | 54/54 | 566,688 | 11,360 | 117 |
| [T288](../reference/fixtures/T288/sim-94.tsv) | 54/54 | 606,376 | 12,150 | 277 |
| [T289](../reference/fixtures/T289/sim-94.tsv) | 54/54 | 659,136 | 13,210 | 277 |
| [T358](../reference/fixtures/T358/sim-94.tsv) | 5/5 | 58,892 | 1,179 | 16 |
| [T360](../reference/fixtures/T360/sim-94.tsv) | 6/6 | 121,528 | 2,433 | 30 |
| [T387](../reference/fixtures/T387/sim-94.tsv) | 4/6 | 84,325 | 1,690 | 16 |

T246 ends naturally in 25 cases and exhausts input in 29. Retain
11,248 historical writer mismatches separately. T288 and T289
ended naturally with 46 and 47 strict source matches. T358 keeps
the extra post-terminal report on S16 and 44 script faults on each
side. T360 keeps 169 script faults on each side. On S53 correcting
the exhaust point moved the first difference from 19,746 to 20,782.
The [two plume corrections](../reference/fixtures/T365/compare-plume2.tsv)
then moved it to 21,209 and restored agreement through the end at
24,279. The installed streams also match the final temporary control.

All 257 combat cases matched 74,584 states, 1,654 checks and 887,213
entries. The 229 short AI cases matched 18,113 states and 578 checks.
T03, T04 and T07 matched 17,795 scored states and 358 checks.
All eight T114 cases matched 488 live states, 16 checks and 120,184
entries. Two additional shutdown views are outside the scored range.

The [transport check](../reference/fixtures/T389/verified-totals.json)
covered [69 distinct ordinary recordings](../reference/fixtures/T389/unique-ordinary.tsv).
All matched 31,809 live states, 690 checks, 387,534 entries and
546 script markers. Two truncated reader logs required retries.
Twenty observer runs matched 4,385 pose readings and 72 births.
These are capped comparisons. They leave post-cap tails separate.

These finite results leave the [acceptance goals](../GOAL.md)
open. The private mounts do not establish independent stock fields.
Service play, ordinary recording exchange, full coverage and
distribution clearance remain unverified.
