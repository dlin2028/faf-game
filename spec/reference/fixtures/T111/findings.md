# T111. One game changed winner

In the [54 full-capacity Atlas games](method.md), **Outer Beacon changed
winner**. The other 53 games reproduced the sim-32 live state and check
files byte for byte. On sim-34 every recording reproduced its own live
states, checks and final results. Eight failed the separate requirement
for one recorded report per scheduled beat.

## The same match on two editions

| Outer Beacon (A29) | [sim-32](../T86/findings.md) | [sim-34](fresh.tsv) |
| --- | ---: | ---: |
| Last live beat | 49,427 | 36,031 |
| Winning team | 3 | 2 |
| Winning armies | 4 | 1, 3, 5, 7 |
| Live states | 49,428 | 36,032 |
| Computed checks and recorded reports | 989 | 721 |

With the same input and seed 4165, the first [state difference](compare.tsv)
occurred at 21,518. Every remaining shared live state differed, 14,514
in total. All 290 common checks from 21,550 through 36,000 differed.
The earlier build continued for 13,396 more states and 268 more checks.
Five [army results](armies.tsv) changed, as did all eight last result
times and build counts. Team 2 won all 54 games in this series.
These outcomes say nothing about which build better matches a stock map.

The [eight model combinations](../T115/findings.md) isolated the early
change to the URS0201 file in this case. The [full-length test](../T117/method.md)
asks if it also predicts the later history. The two-edition comparison
alone cannot separate seven bindings and a desktop revision.

## What the reader established

| [Per-game checks](outcome.tsv) | sim-32 | sim-34 |
| --- | ---: | ---: |
| Natural ends and matching results | 54 | 54 |
| Strict passes including report coverage | 48 | 46 |
| Live states | 620,096 | 606,700 |
| Scheduled checks | 12,430 | 12,162 |
| Reports covering those checks | 12,425 | 12,159 |
| Additional reports | 1 | 5 |
| Frames including shutdown | 620,204 | 606,808 |

All 108 new processes closed normally. [Two batches](runs.tsv) passed
in full, groups 1 and 5. We checked all 277 slots and 85,308 builds.
The declared order in `fresh.tsv` comes from the installed scenario.
Evening Locks lists slots 8 down to 1. The match and results use
numeric army order on that field too. The result check compared
the last event for each army and the end marker with the server
result. It did not depend on the strict verdict.

A second parser checked 229,507,163 Sync payload bytes against the lane
sizes and reconstructed the results and beats. We could reopen the
old state, check, result and recording files for all 54 games. For
the old Sync and lane files we had the A29 bytes and the other 53
outcome receipts. All 53 pairs of new file digests match those
receipts. [Stream identities](streams.tsv) cover the actual server and
reader traces. The [two later states](tails.tsv) and four later checks
are separate from the live comparisons. Each start column identifies
the next possible row even when a check is absent.

## Commands and reports

Both recordings for each case have identical header bytes, one source
selection and only unit advances outside the checks. [The comparison](commands.tsv)
uses the selection and one advance per step up to the earlier end.
The suffix counts all remaining advances. The input hash covers only
the selection and common advances. The capture hash covers the entire
file. An independent byte walk checked lengths, opcodes, actual EOF,
payloads, source, order and prior advances. All 54 files changed.
Delivery moved on 11,143 of 12,155 reports common to both live
intervals. Only the 290 A29 payloads changed. The old 269 later reports
include 268 unmatched A29 checks and one A39 shutdown report.

Of the new 12,164 reports, 1,351 followed exactly the measured number
of advances. The largest lag was 72 on A42. All stored live payloads
agreed with the same build's computed checks. The [eight exceptions](exceptions.tsv)
explain every strict failure.

| Kind | Field and beat | Independent observation |
| --- | --- | --- |
| Missing | A30 24,150 · A01 9,250 · A02 13,200 | Both roles computed the same value. There is no report or delivery position. |
| Extra | A54 8,200 · A39 6,700 · A38 9,300 | The reader computed the value during shutdown. |
| Extra, unobserved value | A08 10,650 · A43 9,100 | The last reader states were 10,649 and 9,097. No comparison value exists. |

A06 had a shutdown check and no extra report. A02 and A39 repeated
their previous faults. Four previous failures passed and six previous
passes failed. A terminal packet can change the strict verdict without
changing any live state. We kept the raw recordings closed and made
no corrections to them.

## Diagnostics

All readers had the same 5,334 ordered registrations. [Access counts](access.tsv)
for the three changed level-zero models count successful read, map
and open operations. A29 read all three. Only A30 also accessed one,
URA0104. The [server and reader warnings](fresh-warnings.tsv) sum
to 2,313 and 2,277. Both roles logged a preferences error in every
game. The AppData and empty preferences columns count matching
messages within those totals. Each role had 30 AI faults, nine
of them on A29 compared with zero there before. Neither role reported
a missing mesh or checksum mismatch.

Only A29 emitted [selector errors](selectors.tsv), four per role
compared with nine before. A successful model read cannot establish
the selector, instance, position or actual effect. The separate
[observed replay](../T110/a29.md) isolates the first changed call
and tests both versions of the ship model.

The [series tests](series.test.mjs) and [command tests](commands.test.mjs)
check the published relationships and rejection cases. Reproduction of
the actual matches requires the [pinned local build](../../../reproduction/sim-34.md)
and private captures. These cases cover the authored Atlas with one
AI setup per field. They cannot establish stock compatibility, cross-play
or service access.
