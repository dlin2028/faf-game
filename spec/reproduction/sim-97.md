# Sim-97 · Boarding, return and water impact

This opt-in edition fixes the timed results for the T411 games
on S29 and S05 and removes the early carrier discrepancy on S51.
All 1,086 [paired comparisons](../reference/fixtures/T425/README.md)
agree up to their live limits. **S50 regresses at 21,174** in a
longer eight-seat game. Keep sim-96 available when reproducing that
difference. The default edition stays at sim-32.

## Build and reproduce

```powershell
.\build.ps1 -Edition sim-97 -LocalLauncher -Output 'out\Transfer Lab'
.\build.ps1 -Edition sim-97 -LocalLauncher -Output 'out\Transfer Lab' -Verify
node spec/inventory/check-generated.mjs --edition sim-97 'out/Transfer Lab/content' --exclude-root field --exclude-root maps
node --test tests/transfer-controls.test.mjs tests/water-impact-controls.test.mjs
```

Use a fresh directory, the [pinned runtime](../reference/runtime-inputs.tsv)
and [transfer specification](../changes/2026-12-29-transfer-controls.md).
The [21 differences](sim-97-changes.tsv) comprise five generated models
and sixteen actions. Both encoders agree on all 1,437 models and 335
actions, 135,341,440 bytes. For the [change file](../forms/editions.md#change-file)
expand the 11,519,895-byte member to 64,510,609 bytes. Check all
719 rows and the LF-delimited digest against [edition.json](../forms/sim-97/edition.json).

The historical installation contains 6,570 files and 3,490,264,818
bytes. The independent installation contains 6,556 files and
3,490,077,550 bytes. Both verify 6,365 generated files and
2,690,287,217 bytes. Both launcher plans passed in Windows
PowerShell and PowerShell 7.

| Manifest | SHA-256 |
| --- | --- |
| Historical | `0a41d2c41afec743347e351e3ba21d85b1453c1c95e32bd726921faf447372bb` |
| Local | `04b18f8bbcaa7fdbb6310feb62329c9ea85acc5b22d0bf152a41764d2ee44799` |
| Native | `990c87d89a2101bee079a3840e770c95c094f8bf2154f6175a29f3cb82fb8c0c` |
| Independent | `e2e6cde5becdac47215a4f2119ee7ce96d838d6282e977b448409b7d27eee023` |

## Differential tests

The [comparison](../reference/fixtures/T425/comparison.tsv) adds
438 jobs to the previous 648. Across 543 paired recordings the
readers agree on 501,466 states, 11,030 checks and 6,571,326
ordered entries. That recovers 50 live and 76 ordered runs,
including 12,094 unequal states and 310 checks. Only 23 jobs
agree through their reader tails. A post-limit firing probe lost
strict agreement. Six stored reports are missing. Keep these
limitations separate from the measured simulation window.

The [inventory](../reference/fixtures/T425/sim-97.json) covers
398 of 675 registered IDs across these tests. For applicable
operations 1,613 have matched observations, 100 are blocked and
4,420 remain untested. There are 737 structural leads grouped
by 476 first unequal ancestors. A model read does not establish
use of every selector on that model.

The independent [transport checks](../reference/fixtures/T425/verified-totals.json)
cover 69 distinct ordinary recordings with 31,809 live states,
690 checks, 387,534 entries and 546 markers. Twenty observer
runs agree on 4,385 points and 72 projectile births.

## Long games

Score the checked live states and scheduled checks against each
reference reader. Preserve timed results, missing packets and
reader suffixes separately. The earlier T246 writer disagreements
remain visible. T288 uses independent fields. The other stock
campaigns require private field inputs. T414 extends two capped
T411 games and is not an independent sample of starts.

| Set | Aligned | Live comparison window | Scheduled checks | Timed results matched |
| --- | ---: | ---: | ---: | ---: |
| [T246](../reference/fixtures/T246/sim-97.tsv) | 54/54 | 566,688 | 11,360 | 117/117 in 25 completed games |
| [T288](../reference/fixtures/T288/sim-97.tsv) | 54/54 | 606,376 | 12,150 | 277/277 |
| [T289](../reference/fixtures/T289/sim-97.tsv) | 54/54 | 659,136 | 13,210 | 277/277 |
| [T358](../reference/fixtures/T358/sim-97.tsv) | 5/5 | 58,892 | 1,179 | 16/16 |
| [T360](../reference/fixtures/T360/sim-97.tsv) | 6/6 | 121,528 | 2,433 | 30/30 |
| [T387](../reference/fixtures/T387/sim-97.tsv) | 5/6 | 99,380 | 1,991 | 24/32 |
| [T411](../reference/fixtures/T411/sim-97.tsv) | 5/5 | 117,662 | 2,356 | 19/19 and two prefixes |
| [T414](../reference/fixtures/T414/sim-97.tsv) | 1/2 | 76,016 | 1,522 | 4/12 |
| [T423](../reference/fixtures/T423/sim-97.tsv) | 4/6 | 135,384 | 2,710 | 23/31 |

T246 reaches 25 natural ends and exhausts 29 files. The exhausted
files list 48 reference results with no timed reader counterparts.
Count none of them as verified. The 11,246 historical verdict
differences are consistent with the [earlier repeat](sim-96.md#ordinary-readers).
The state and computed check streams agree with the reference reader.

The S50 regression changes 2,618 states and 52 checks. Extended
S51 first differs at 38,958, after the earlier 14,727 difference
has cleared. S47 now matches throughout. S48 first differs at
21,265 despite agreement on all six results. S30 first differs
at 20,149. It has 20,177 unequal and 1,346 missing live states,
404 unequal and 27 missing checks. None of its eight results
match at the reference beat.

The 257 combat runs agree across 74,584 states, 1,654 checks and
887,213 entries. The 229 short AI cases agree across 18,113 states
and 578 checks. T03, T04 and T07 agree across 17,795 scored states
and 358 checks. Two passes over the four T114 recordings agree
on 488 live states, 16 checks and 120,184 ordered entries.

The [compatibility requirements](../GOAL.md) remain open for
standalone stock fields, service play, native client replay
exchange, complete simulation coverage and distribution review.
