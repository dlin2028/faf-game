# T79 · Five named lookups on four creation fields

The FAF 3840 reference returned a bounded, zero-based slot for each
[failed A29 request](attribution.md). Sim-30 missed all five exact
names on the same models. The [paired results](short-lookups.tsv) and
[reference queries](a29-model-queries.tsv) follow T06 creation order.
Each model and name is new to the earlier query tables. None of the
five indices conflicts with a previously measured name on that model.

| Field | Unit | Selector | Reference slot | Model size in slots |
| --- | --- | --- | ---: | ---: |
| final1 | UES0202 | Back_Turret02_Projectile03 | 24 | 29 |
| final2 | UAA0203 | Turret_Muzzle04 | 10 | 11 |
| final3 | URA0104 | Char02 | 4 | 59 |
| final3 | URS0201 | AA_Barrel_L01 | 39 | 45 |
| final4 | XSL0303 | Exhaust_Center | 10 | 16 |

Each [T06 recording](actors.tsv) had a plain reader and an observed
reader on each provider. Only the observed script added one IsValidBone
call per targeted pair. The private audit checked the expected direct
model read on every pass and matched each logged boolean to one native
validity test. The [16 reader receipts](short-readers.tsv) count all
access operations and selector calls captured, including unrelated
calls. Each observed pass logged a count and a result per targeted
unit. Plain passes had no selector capture.

Within each provider the full state and check files matched across
the two roles. All 16 also matched the corresponding
[T76 series 2 streams](../T76/identity-streams.tsv) for states, checks
and registration order. The [warning categories](short-notices.tsv)
matched in order within each pair. All readers logged eight warnings
in common by category. The six readers reporting a mismatch each added
a checksum warning at the end. Operation totals varied by up to two
between plain and observed roles.

## Differences between providers

All four [comparisons](short-controls.tsv) reproduce the
[T71 pattern](../T71/coverage.tsv). The [states](short-samples.tsv)
agree through beat 4 and differ at every beat from 5 through 60.
They also differ throughout shutdown, three later states on final3
and twelve on each other field. The computed checks agree at beat 0
and differ at beat 50.

All seven [stored reports](short-reports.tsv) match the reference.
The six sim-30 readers on final1, final2 and final4 each reported one
mismatch and exited 1. Both sim-30 readers on final3 exited 0 because
its recording [omits the beat 50 report](../T59/a29-coverage.tsv).
All eight reference readers exited 0.

The [public checks](short.test.mjs) reconstruct the state and check
files as beat, space, digest and CRLF. They hash the ordered warnings
as one category per LF-terminated line. The operation totals are
specific to these runs. The observations support the five lookups
only. They do not show that those lookups caused the state differences
or establish simulation or lobby compatibility.
