# T289 · Full-seat AI on stock fields

Use [case order and match identities](cases.tsv) from T02 and T111.
Verify the four [field files](fields.tsv) per case. Use the original
scenario argument from the map index and otherwise preserve the
T111 plan. Keep seed 4165. The first AI uses rushcheat and the rest
use easy. Cycle factions 1, 3, 2, 4 and alternate teams 2, 3. Seats
and army order agree with the T111 templates. Keep default game speed.

Use [T288](../T288/method.md#runs) with the per-case watchdog and
stop beat, native writer and reader. Keep the nine FAF packages
ahead of the eleven [reference packages](providers.tsv). Mount only
the selected stock directory under its canonical lowercase map path
after those packages. Use no Atlas inputs in the reference process.
For the installed reader follow T222 with the same field-only mount
over the edition's regular provider. Verify actual field, closed
recording identities, single authority, source zero and lack of
player control. This private comparison needs stock map files.

## Scoring

Check every live state starting at zero and every multiple of 50
through the reference end, inclusive. Keep scheduled computed checks
separate from stored report coverage. Record the first unequal common
row and count missing suffixes independently. Compare observed end
and the ordered army, result and beat triples from the sync lanes.
Count a live match only if every required row is present and equal,
the event sequence and end agree, and the reader reports no unequal
checks or desyncs. Require equal state and check row counts and
values through both shutdown tails as well for a full reader match.
An absent end is recorded as a dash. Preserve complete server,
reader and command evidence privately.

[Original writer and reader](stock-results.tsv) produced 54 natural
ends and 277 army outcomes. Only 47 recordings pass strict report
admission. Five lack expected reports and two have extras. Keep
diagnostics such as reader script faults visible even for aligned
streams. The same 54 untouched inputs were replayed on
[sim-89](sim-89.tsv) and [sim-90](sim-90.tsv). The full reader
count rises from 8 to 48. S09, S11, S29, S30, S50 and S52 still
diverge. See the [comparison](../../../reproduction/sim-90.md#stock-fields).
No original map files or native recordings are included here.
