# T115. One model predicts the Outer Beacon split through beat 21,600

All eight [interventions](method.md) followed the edition that
supplied the URS0201 level-zero model. Its replacement alone
reproduced the changed history. Returning just that model to the
earlier version restored the previous history. Choosing the
URA0104 or XEA0306 file as the predictor classified four of eight
runs correctly in each case.

All eight stopped recordings **failed strict coverage**. The
servers computed the final digest at beat 21,600. None delivered
it to the recording before the stop. No stopped run had a winner.

## Intervention

| Run | Label | Files from sim-34 | Matching history |
| ---: | --- | --- | --- |
| 1 | B | None | B |
| 2 | T | All three | T |
| 3 | S | URS0201 | T |
| 4 | AX | URA0104, XEA0306 | B |
| 5 | A | URA0104 | B |
| 6 | SX | URS0201, XEA0306 | T |
| 7 | X | XEA0306 | B |
| 8 | SA | URS0201, URA0104 | T |

The [inputs](inputs.tsv) were complete independent copies or the
two intact parents. B is sim-33. T is sim-34. Every file came
from a verified parent. Each model column uses 1 for T and 0 for
B. Physical file identity and hash checks covered all 52,000
manifest entries. The same eight-seat match, ordinary server,
clock and command lead applied throughout.

The [measured classes](arms.tsv) agree through 21,517 and differ
at all 83 subsequent states. Of the 433 computed checks on each
side, only 21,550 and 21,600 differ. This accounts for all
172,808 server states and 3,464 checks. The [boundary samples](boundary.tsv)
keep the two final live checks distinct from the positions of
their recorded reports.

Each B history logged two `CannonBarrel_L` failures. The T
histories logged none. The [counts](warnings.tsv) include one
startup profile warning in each stopped run. The [selector
table](selectors.tsv) uses SHA-256 of the exact case-sensitive
name in UTF-8 without a line ending. A disappearing warning
alone cannot locate the first use of the selector.

## Recording boundary

All [recordings](recordings.tsv) shared the same 3,587-byte
header and the same source selection and first 21,600 single
advances. The eight stopped files each closed with 21,601 advances
and 432 reports. None had an extra, duplicate, reordered, late,
wrong-source or wrong-value report. In the B and T recordings, 221
of those 432 reports moved to a different place in the stream.
Only the value at 21,550 changed.

The [positions](reports.tsv) give the number of advances preceding
each report. A blank means absent. The two complete earlier games
did deliver the report for 21,600 after 21,601 and 21,605 advances
respectively. This cannot supply a missing position in a stopped file.

## Longer controls

Labels 32 and 34 refer to [T86](../T86/fresh.tsv) and the
[fresh sim-34 game](../T111/method.md). Their [complete histories](history.tsv)
differ on 14,514 states and 290 computed checks through 36,031.
The earlier game continued for another 13,396 states. Their
[army results](outcomes.tsv) show team 3 winning first and team 2
winning in the new game. Each army's last result beat changed.

[All 45 comparisons](pairs.tsv) use the shorter live interval,
inclusive. A blank difference position denotes zero differences.
Each later report is classified by its measured beat. The two
prefix hash columns in `arms.tsv` use lowercase digest values
joined by LF without a final LF.

## Limits and checks

An independent parser reopened the recordings to EOF, compared
all live states, checks and seals, and exercised 27 negative
controls. The older retained T86 evidence lacks separate process
status files. The [public checks](prefix.test.mjs) verify the
screened data and predictions. They cannot replay private inputs.

The intervention identifies a whole model in this prefix. It
cannot distinguish an individual name, transform, caller or timing
effect, explain the later winner, or establish behavior on any
original map. The [full-length reversal](../T117/method.md)
tests the outcome separately.
