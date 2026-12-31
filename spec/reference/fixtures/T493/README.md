# T493 · Installed sim-106 results

The installed [sim-106 provider](../../../reproduction/sim-106.md)
matched the measured live interval in all 1,652 recordings. Compare
the [same 1,596 inputs](../T488/README.md) plus the 56 new recordings
listed below. The [recording register](recordings.tsv) binds the
script and replay digests. Keep the original seed, field, engine
and settings and omit any diagnostic replacements. All 826 pairs
agree on the common behavior of the ordinary and observed runs.

## Changes from sim-105

| Recordings | Count | Previously unequal runs | Unequal markers before | Unequal markers after |
| --- | ---: | ---: | ---: | ---: |
| [External factory](../T489/README.md) | 28 | 14 | 4,466 | 0 |
| [Resource cycles](../T491/README.md) | 8 | 4 | 13,386 | 0 |
| [Personal shield](../T494/README.md) | 20 | 2 | 3,188 | 0 |

All [20 first differences](first.tsv) occurred at script tick 5.
The 21,040 unequal markers included 18,324 point observations.
No state or computed check differed in either run of this set.
The [totals](comparison.tsv) include 764,016 live states and views,
16,790 scheduled checks, 10,330,724 ordered entries and 5,985,983
script markers. Seven embedded reports were absent. The computed
checks at those beats agreed.

## Scope

Twenty cases kept strict agreement, seven gained it and four lost
it. The [four losses](tails.tsv) first differ in the presence of
extra views and entries after the cap, at beats 468, 922, 318 and
225. See the [individual changes](changes.tsv). Across the portfolio,
11,390 view rows and 93,596 entry rows differ after the cap.
Twenty-eight pairs of reader tails agree. Twenty-seven recordings
pass all strict checks.

The [675-ID table](operations.tsv) records 2,298 matched operations,
100 blocked and 3,735 untested. The runs exercise 603 IDs.
The [coverage report](sim-106.json) groups 395 structural differences
under 325 first unequal controls. Of these, 28 groups affect 14
models loaded in T246. The 127 observed action paths with unequal
channels need further testing. A model load alone does not establish
an unequal simulation operation.

Separate later cargo-loss trials on this same installation found
state differences at beats 273 and 274. Those trials are outside
the 1,652 cases here. These test intervals do not establish universal
agreement or final outcomes.

## Air transport

The [69 ordinary recordings](unique-ordinary.tsv) matched 31,809 live
states and views, 690 checks, 387,534 ordered entries and 546 markers.
The [observed runs](verified-totals.json) matched all 4,385 pose
samples and 72 projectile births. The tests cover the recorded landings,
mixed loads, releases and shots.
