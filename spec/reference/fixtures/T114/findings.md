# T114. Seven creation lookups changed and state histories matched sim-32

Both sim-33 and sim-34 reproduced the historical sim-32 state and check
streams on all four fields. Sim-34 resolved the seven names that sim-33
missed. Three of eight [ordinary repeat pairs](repeats.tsv) failed exact
equality. The longer files contained additional copies of the final view
payload.

## What repeated

[T110](../T110/method.md) stopped after passes 7 and 8 produced 74 and 76
final2 views on sim-34. Both had 73 states. Reopening the captures
confirmed two extra packets at beats 74 and 75 with 552 entries. The
remaining 16 short passes in T110 stayed unopened. [T114](method.md)
started a separate series. All four new final2 passes produced 74 views.

Each row below gives the [packet counts](packets.tsv) in pass order. F
denotes the [sim-32 control](../T85/ordinary-readers.tsv) from series 81. R
denotes the reference from series 01.

| Field | F | sim-33 first | sim-34 first | sim-34 repeat | sim-33 repeat |
| --- | ---: | ---: | ---: | ---: | ---: |
| final2 | 74 | 74 | 74 | 74 | 74 |
| final4 | 74 | 74 | 74 | 74 | 74 |
| final3 | 65 | 65 | 74 | 66 | 70 |
| final1 | 74 | 74 | 74 | 75 | 74 |

Twelve of 16 ordinary passes matched all five F streams. Across the other
four, the 16 extra packets contained 4,801 entries. Each packet reproduced
the last F packet and every ordered entry after removing only the beat
number. Final3 repeated 301 entries per packet and final1 repeated 286.
Every pass retained all historical shutdown rows. The captures do not
identify why the reader delivered additional packets.

## Live history and reports

For beats 0 through 60, a four-field set contained 60,092 entries. All
matched F. Against R, 971 entries differed on final1, 56 on final2, 103 on
final3 and none on final4. The first state and view differences were at
beat 5 on final1, final2 and final3. The [comparisons](comparison.tsv) keep
the later common rows separate. They exclude the additional packets counted
above. Row numbers start at one within each interval.

All [recordings](inputs.tsv) used seed 9821, one army and no player orders.
The [readers](../T85/lookup-tools.tsv) used focus -1 and the
[fixed map files](../T85/ordinary-inputs.tsv). Source zero delivered a
matching beat 0 [report](reports.tsv) before the first advance. Each stored
beat 50 report arrived after 64 advances. On final1 and final2 the computed
checks differed from the stored ones, and the reader exited 1. Final3 had
no report at 50. Its computed check differed from R despite exit 0. Final4
matched and exited 0. Every [reader](readers.tsv) retained 64 states for
final3 or 73 for the other fields, both checks and the 5,334 ordered
registrations.

## Creation calls

Passes 17 through 24 paired the original script and the
[T104 probe](../T104/method.md) on final3, then final1. Both roles matched
their ordinary states, checks, registrations, ordered warnings, report
results and exits. Neither role recorded views.

The [actor and script observations](observations.tsv) agree with the native
calls. In [plan order](../T104/plan.tsv), sim-34 returned slots 26, 32 and
38 on final3 and 111, 112, 104 and 94 on final1. Each edition recorded
2,331 and 2,334 [calls](statuses.tsv), respectively. All 4,658 other paired
rows agreed. Both editions retained the two UEB0101 `Floatation` misses at
call ordinals 36 and 1,027. An ordinal records call order only. These
results establish creation lookup behavior on these recordings. They do not
establish combat behavior or service parity.

## Reconstructing the comparisons

The independent recount checked recording commands,
[model reads](models.tsv), [operation counts](operations.tsv) and
[metadata requests](metadata.tsv). Seven of nine mounted packages had data
reads. The recount compared native totals, ordered lane entries and
terminal payloads against the original files. It checked each probe against
the actor, method, argument, name, script result and
[slot](../T104/results.tsv).

Run `node --test spec/reference/fixtures/T114/evidence.test.mjs` from
the repository root. The [public test](evidence.test.mjs) reconstructs
commands, state and check hashes, differences, repeat lengths and probe
pairs from the screened tables and earlier controls. The raw packet,
access and selector streams remain private. Rechecking their contents
requires the original captures.
