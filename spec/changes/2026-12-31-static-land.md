# T544 · Land riders without a declared fold or death clip

Start with the seven static land rows in the [T540 screen](../reference/fixtures/T540/roster.tsv).
Use the [T540 procedure](2026-12-31-rider-gaps.md) and sim-113.
Choose URA0104 for all seven. Keep script seed 422, engine seed
9821, the flat test field and the same loss at 250 and cap at 500.
Set the job family to `cargo` followed by the uppercase ID and a
decimal scout count. Use zero first. Pair ordinary and observed
arms, in that order. Include root and the full reference path for
every endpoint, sorted and deduplicated. Record the simulation's
selected slot at every destruction timer read, even outside this
endpoint set. Keep the numeric rider anchor where available.
Do not substitute root for an absent named rider anchor.

| Rider | Class | Endpoints | Test for changed slot |
| --- | ---: | --- | --- |
| UAL0304 | 3 | 4, 5 | 4 |
| UAL0111 | 2 | 2, 5, 6, 9 | 2, 5, 6 |
| UAL0104 | 1 | 4, 5 | 4 |
| URL0111 | 2 | 5, 6 | 6 through 0, 1, 2 |
| UEC0001 | 2 | 1–4 | 1–4 |
| URC0001 | 2 | 1, 2 | 1, 2 |
| OPE6003 | 2 | 1–4 | 1–4 |

The last and fifth rows share the UEC0001 model. Record their own
unit behavior. OPE6003 may take a different death path. Validate
the mounted model path, all distinct actions actually read, both
clocks, attachment, release, loss, removal and timer activity
separately. An undeclared action or a missing observation cannot
establish a motionless pose. Use the [numeric inputs](../reference/fixtures/T544/plan.tsv)
for both parent chains. Preserve the original URL0306 test and
its slot 8 evidence. For new rows report every watched slot
individually, including absent observations.

For a rider reaching the sinking timer, vary the scout count by
one up to eight if a timer read on a changed slot is still missing.
Stop at the first live disagreement, full observed coverage of
the changed slots or exhaustion. Keep all attempted counts. Skip
extra counts for an absent timer or failure to load. If only one
of several slots was read, retain which were missed. A projection
onto an earlier rider body prioritizes a trial and cannot establish
an actual read.

Compare reference writer and reader first. Verify that both arms
produce the same common stream including each live state, check,
view and ordered entry. Require exact action and timer order.
Record the measured body, forward vectors, slot XYZ, slot number,
full parent path, signed local inputs, surface, side, draw number,
helper and arguments at a changed read. Use the V2 join with
translation scaled once and compare both reconstructed poses
before attributing a branch to rest or parent. Preserve earlier
causes, extra faults, any unobserved controls, incomplete runs,
missing reports and shutdown effects. Keep all failed and faulting
comparisons separate from clean coverage. Recheck a candidate
correction with the same native recordings in both arms.
