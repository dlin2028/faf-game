# T334 · Roster damage screen

Follow [T333](../T333/method.md) with the [seeded selector](../../../changes/2026-12-29-roster-damage.md)
and installed [sim-90](../../../reproduction/sim-90.md). Use roster seed
3840 and keep match seed 9821. All 675 IDs receive an explicit decision.
The 219 actors in this screen include 21 priority damage paths, 33 other
paths on observed models, 46 remaining structural candidates and 119
controls. Defer 456 IDs with the reasons in the generated selection.
Recompute for each new installation. Replay the earlier jobs unchanged
as a regression set as well.

[Priorities](priorities.tsv) preserves 227 structural candidates
on the eligible actors and flags the 100 chosen ancestors.
Group by model, scale and numeric slot. For controls use slot zero.
Use groups of eight in plan order and preserve the final partial group.
Three ordinary/observer pairs share recording bytes within the pair,
at group indices 8, 10 and 11. All 56 scenario scripts and evidence
manifests are distinct. Never use recording identity alone as a job key.

| Window | Offset | Groups | Actors | Recording and script identities | Results |
| --- | ---: | ---: | ---: | --- | --- |
| A | 0 | 2 | 16 | [Pins](injury3840a-pins.tsv) | [Outcomes](injury3840a-outcomes.tsv) |
| B | 2 | 7 | 56 | [Pins](injury3840b-pins.tsv) | [Outcomes](injury3840b-outcomes.tsv) |
| C | 9 | 7 | 56 | [Pins](injury3840c-pins.tsv) | [Outcomes](injury3840c-outcomes.tsv) |
| D | 16 | 6 | 48 | [Pins](injury3840d-pins.tsv) | [Outcomes](injury3840d-outcomes.tsv) |
| E | 22 | 6 | 43 | [Pins](injury3840e-pins.tsv) | [Outcomes](injury3840e-outcomes.tsv) |

## Measured behavior

All 28 [pairs](roster.tsv) agree on common events and live streams.
In each probe every actor takes damage, dies and disappears. No actor
starts below maximum HP. XRL0302 disappears without a wreck callback
or a reclaimable. The other 218 sites have reclaimables and five
also have a unit. Keep these observations separate.

All 21 [gameplay reads](readers.tsv) match and precede the first hit.
The [point samples](points.tsv) on 272 actor/slot pairs include
99 differences at tick 5, 26 that begin later and 147 matching pairs.
Of 20,886 sampled positions and forward directions, 8,066 differ.
The observer reads use a saved method outside the gameplay wrappers.
A differing observer position does not establish a gameplay desync.
All 13,496 live states and views, 280 computed checks and 227,198
ordered entries match in installed sim-90.

## Combined suite

Use the [batch commands](../../../../tools/differential/INJURY.md)
to compare the 40 earlier [T329](../T329/method.md) runs, the four
T333 jobs and the five windows in order. [All 100 trials](trials.tsv)
agree on the 29,850 live states and views, 642 computed checks and
452,742 ordered entries. All 50 observer pairs are neutral in the
scored interval. Across 119,723 event rows, 8,426 point observations
and three other reads differ. The latter belong to T318. Two native
reports are missing. After the cap 783 view and 5,632 entry rows
differ. No run qualifies as a strict complete recording.

The [26 mechanics](mechanics.tsv) cover 6,133 applicable actor and
operation pairs. Matched observations increase from 36 to 539.
Keep 100 blocked and 5,494 untested. No observed difference in these
categories erases the separate attachment findings. Death effect
counts include only sampled actors for which the inventory lists
that mechanic and the callback was observed.
