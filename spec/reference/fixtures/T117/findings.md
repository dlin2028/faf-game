# T117. The first split in Outer Beacon predicts only part of the game

The new URS0201 ship alone reproduced the entire new history on the
older background. **The reverse prediction failed.** Restoring the
older ship on the newer background reproduced the older game through
31,631. The older control ended at 49,427 with army 4 winning. The reverse
trial was still running at 112,000. In a separate run from zero,
army 3 won and the game ended at 112,567.

## Which games ended

B is sim-33. S, A and X denote the sim-34 files for URS0201,
URA0104 and XEA0306. T has all three. C and H change one ship
joint each on B. The [trial rows](trials.tsv) retain the last
result beat and build count in army order, the actual order of
result events, and the four separate verdicts for coverage,
strict playback, outcomes and their conjunction.

| Trial | Last live beat | Winning team | Winning armies | Test |
| --- | ---: | ---: | --- | --- |
| B | 49,427 | 3 | 4 | Historical sim-32 reproduced |
| T | 36,031 | 2 | 1, 3, 5, 7 | Fresh sim-34 reproduced |
| S | 36,031 | 2 | 1, 3, 5, 7 | T reproduced |
| AX | 112,000 | Unknown | Unknown | Stopped with six defeats |
| A | 46,771 | 2 | 3, 5 | Followed AX through 31,700 |
| X | 77,487 | 3 | 4 | Followed B through 31,700 |
| SX and SA | 36,031 | 2 | 1, 3, 5, 7 | Each reproduced T |
| AX224 | 112,567 | 2 | 3 | Reproduced AX through the stop |
| C | 45,211 | 2 | 1, 3, 5, 7 | Failed full S prediction |
| H | 47,027 | 3 | 4 | Failed full B prediction |

The initial [T117](method.md) summaries gave empty winner lists for
B, T and S. The first summary script looked for `victory` and missed
the reported `victory 10`. The server results, printed event order and decoded
reader events agree on the winners above. The [historical army
rows](../T115/outcomes.tsv), [live and reader streams](../T111/streams.tsv),
Sync, lane sizes and [shutdown states](../T115/history.tsv) agree too.
The trial rows preserve the empty lists under `summaryWinners`. AX had
no winner. AX224 recorded individual results without that summary
field. The six other summaries agree with the recount.

## What changed across the eight combinations

All eight servers reproduced their [own stopped files](../T115/findings.md)
through 21,600, including the check at that beat. The [T119 tests](../T119/method.md)
all held. A agreed with B through 31,631. A and AX then agreed
through 41,324. X followed B through 36,465. SX and SA matched T
through the end. Among the 28 pairs, the six pairs within S, SX, SA
and T matched completely. In every other pair the first inequality
persisted through the last shared live state and every check from
the first unequal check onward.

| Changed file | Pairs | First unequal state | First unequal check |
| --- | --- | ---: | ---: |
| S | B/S, A/SA, X/SX, AX/T | 21,518 | 21,550 |
| A | B/A, X/AX | 31,632 | 31,650 |
| A | S/SA, SX/T | None | None |
| X | B/X | 36,466 | 36,500 |
| X | A/AX | 41,325 | 41,350 |
| X | S/SX, SA/T | None | None |

These edges cover all four sides of each of the six faces. The
ship split held with either choice of either aircraft. With the
old ship, A changed the time of the first X effect. The new ship
games ended before either observed X split. They passed 31,632
without the A split. Nothing here tests later use on that path.
B and X had the same winners with three changed result times
and three changed build counts. A and SA kept team 2 while the
winning armies changed.

## What the old recording can show

Both [T110 reversals](../T110/a29.md#one-model-explains-the-first-change)
still failed strict playback and exited 1. Forward matched fresh S
through 36,031, both later reader states and the eight result events.
It had 290 desyncs against the old recording and 268 reports beyond
the end. Sync bytes matched S. Lane bytes differed.

Reverse matched fresh AX through 49,427 and all 13 additional
recorded advances through 49,440. Both agreed with B at state 31,631
and check 31,600. Both split from B at 31,632 and 31,650. The
next 50 states through [31,682](reversals.tsv) all agreed between
reverse and AX. All 356 checks from 31,650 through 49,400 disagreed
with the old recording.
Reverse reached EOF with only five defeats and no end event despite
the native game-over flag. Its [two shutdown rows](later.tsv) differed
from live AX at 49,441 and 49,442. AX had another 62,558 server
states and 1,252 checks after those rows. Its reader had four more
states beyond its own stop.

## The longer AX game

Only AX qualified for [T120](../T120/method.md). The first server
stopped at 112,000 without results for armies 3 and 4, final stats
or an end marker. Its reader exited zero with no mismatch. The
strict check rejected the stop and the outcome check lacked a native
end. The recording omitted report 112,000. There is no draw verdict.

AX224 restarted from zero with a 224,000 limit. Both stopped files
were exact, line-closed prefixes of the longer files. They covered
112,001 states in 2,688,915 bytes and 2,241 checks in 89,658 bytes.
All six defeats recurred in order at the same beats. Of 2,240 common
reports, 1,988 moved and none changed value. AX224 delivered 112,000
after 112,011 advances. The earlier reader's next two rows matched
live AX224 at 112,001 and 112,002. Both shutdown rows differed at
112,003 and 112,004.

The longer server added 567 live states and 11 checks. Army 4 lost
at 112,485 and army 3 won at 112,537. AX224 passed strict playback
and outcome verification.
Its result belongs only to that run.

## Separating the ship joints

The two [T122 mesh predictions](../T122/method.md) agreed on all
four ship and manifest hashes. The binary check used seven controls.
The recipe check rejected 58 invalid cases. Five further checks rejected
fields exchanged between C and H. C takes slot 32 from S and H takes
slot 38. The [inputs](inputs.tsv) match the [short attack installations](../T122/actor-runs.tsv).
Both failed automatic air predictions and the later torpedo errors
remain in the [combat findings](../T122/actor-findings.md).

| Ship pair | First unequal state | First unequal check | Unequal states | Unequal checks |
| --- | ---: | ---: | ---: | ---: |
| B/C | 21,518 | 21,550 | 23,694 | 474 |
| B/H | 25,500 | 25,500 | 21,528 | 431 |
| B/S | 21,518 | 21,550 | 14,514 | 290 |
| C/H | 21,518 | 21,550 | 23,694 | 474 |
| C/S | 26,972 | 27,000 | 9,060 | 181 |
| H/S | 21,518 | 21,550 | 14,514 | 290 |

C followed S and H followed B through 21,600, including state
21,518 and check 21,550. The opposite short controls differed
on 83 states and two checks each. Slot 32 separated the histories
first on both backgrounds. Slot 38 mattered later on each. Neither
pair returned to equality. C retained S's winners and ran 9,180
beats longer, changing six result times and seven build counts.
H retained B's winner and finished 2,400 beats earlier, changing
seven times and five counts. Neither needed an extension.

## How to read the evidence

The [T115 match and tools](../T115/inputs.tsv) and [ordinary reader](../T110/a29-inputs.tsv)
used seed 4165, eight AI seats in order, speed 10, default lead and
reader focus −1. Each installation had 6,500 files. All trials
except AX224 used a 112,000 limit. Before launch, an undefined protocol
variable blocked A and X. A stale path to the A receipt then blocked
SX and SA. The corrected launchers checked the actual receipts before
starting those games. All 22 processes exited zero within
21,600 seconds each. All readers registered the same 5,334 IDs in
order. The [stream receipts](streams.tsv) use SHA-256 of closed files.
The final three columns count reader model reads. Prefix hashes in
the inputs table cover the full native rows through 21,600, or
112,000 for AX224.

The independent recount compared 634,625 live states and 12,698
checks per role with no differences. The readers added 24 later
states and no later checks. Each recording had the same 3,587-byte
setup, one selection of source zero, single advances and reports.
There were 634,697 advances and 12,697 stored reports. Every stored
value matched its check in the same game. None was extra, duplicate,
out of order, mistimed or from another source.

The [delays](delays.tsv) give prior advances minus measured beat.
A dash marks absence or an inapplicable value. All eight short
recordings still lack 21,600. All eleven new recordings delivered
it after 21,602 to 21,605 advances. B, T and S reproduced their
assigned controls despite 939, 467 and 502 moved reports respectively.
The full historical positions came from an earlier scan checked
against [published positions](../T115/reports.tsv) through 21,600
and the [T111 totals](../T111/commands.tsv).

The [pairs](pairs.tsv) and [report comparisons](reports.tsv) use
the earlier live end, inclusive. B/S appears once across both
designs. Each [split](splits.tsv) starts an unbroken unequal
interval. Left and right counts give unmatched rows. Result and
time changes count only armies with both results. Terminal equality
also requires equal end, result sequence, times and build counts.
Advance suffixes count advances beyond the earlier last beat. Report changes
compare values by source and measured beat. Only one-sided reports
inside that interval enter `leftOnly` or `rightOnly`. Later reports
are separate.

The [warnings](warnings.tsv) total 4,671 on servers and 4,689 on
readers. B reproduced both earlier warning counts. T and S each
had three fewer server warnings and one fewer reader warning than
[fresh sim-34](../T111/fresh-warnings.tsv). The differences match
the startup and preferences counts. Each role had 80 selector
failures across all eleven trials. The [ordered names](selector-order.tsv)
agreed within every trial. C retained two slot 38 failures and H two
slot 32 failures. The last four count columns before the slot
counts subdivide other warnings. Order hashes use category tokens
or selector spellings in order, joined by LF without a final LF.
A missing warning cannot establish a successful call.

The private recount exercised 46 controls. Run
`node --test spec/reference/fixtures/T117/evidence.test.mjs` to
check the screened comparisons offline. The tests cannot recreate
private observations. Each joint intervention includes its label
and transform together. These trials cannot isolate either part,
date an untimed query, establish an original pose or winner, or
select a release.
