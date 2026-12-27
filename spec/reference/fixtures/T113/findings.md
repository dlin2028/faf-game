# T113. All seven names resolve. Four live histories change.

All seven [creation bindings](../../../changes/2026-12-27-creation-bindings.md)
passed the new-actor checks on sim-34. Each XEA0306 marker followed
its own barrel, including when all four tips started at the same point.
Both transports carried and released the same passengers in both load orders.

**Four cases failed live equality between editions.** Three automatic
attacks changed the projectile stream. One death changed later states
even though the sampled actors had the same history. Some later
effect requests still failed on sim-34.

| Case | Unequal server states and army-zero packets | Unequal scheduled checks |
| --- | --- | --- |
| URS0201 against land | 21–220, 200 | 50, 100, 150, 200 |
| URS0201 against UEA0107 | 11–220, 210 | 50, 100, 150, 200 |
| XEA0306 against UEA0107 | 13–220, 208 | 50, 100, 150, 200 |
| URA0104 death, seed 9821 | 54–97, 44 | 100, 150, 200 |

The remaining [pairs](pairs.tsv) agreed on these live streams.
All tests used [the frozen cases](method.md). In the [T116 exchanges](../T116/findings.md)
each difference followed the whole changed model. Those tests leave
the contribution of each name within the model open.

## Creation and transport

The two ordinary writers each created all five [requested actors](births.tsv)
at tick 5. Each of the seven [probes](probes.tsv) changed from false
with the old `Lug` name to true with the requested name at the exact
slot. The five playback controls retained their expected results.
`Floatation` missed once on URB0101 and twice on UEB0101.

All eight [load and unload runs](transport.tsv) passed. N was the nearer
medium through pickup. N took slot 3. F took 22 on URA0104 and 5 on
XEA0306. S took 9 on both. Each medium had a four-way nearest tie among
small hooks. The first two in physical order determined the
[reservation](reservations.tsv). The world-space addition and inverse
pose both matter before measuring the local distances.

The attach callbacks arrived S, N, F on URA0104 and N, S, F on XEA0306.
Full [cargo membership](carriage.tsv) was S, F, N from samples 60–251
and 60–243 respectively. Both released S, F, N. The measured parent,
loaded displacement, final land layer, health and [destination
distances](cargo.tsv) confirm carriage for each passenger. Reversing
the submitted list left the assignments unchanged.

## Separate four barrels

In all ten [motion runs](motion.tsv), the body descended as in its
same-edition zero control. The 71 samples per run retained equal turret
poses, directions, unselected branches and plasma tips. The selected
barrel advanced at 25, reversed at 41 and returned at 57. In each
sim-34 arm only its marker moved relative to control, for exactly
32 samples. The old sim-33 slots stayed on their original paths.

The binary32 barrel calculation adds the slider goal to the scaled
local link, rotates that link in the turret frame, then adds the
turret position. With the measured forward direction `(0,s,c)`, the
rotated Y and Z components are `yc + zs` and `zc − ys`. Round every
product and addition. As a separate check, adding the movement to
the already rounded world point missed the Y coordinate on all 16
negative samples per selected arm. The [marker formula](method.md#move-one-barrel-at-a-time)
passed at every tick.

Every induced sim-33 call returned the exact unknown-name failure.
The candidate produced 32 qualifying lockstep creates per run and
160 in total. Each had a unique ID in its run and a matching client
record. The largest first-position displacement error was
0.00006866455078125 world units on either side, within 0.01.
All other printed positions matched the same stream's control.
Comparing absolute positions across streams, the client printed Y
0.01 lower in 120 pairs. The other 40 pairs matched on every axis.
These [observations](effects.tsv)
establish placement on creation at each tested displacement.
Continuous tracking of an existing effect across a change remains
inconclusive.

## Automatic combat

All listed weapons acquired the intended target and changed their
body-relative [aim](aim.tsv) compared with hold. The twelve hold
trials had no shooter projectile requests or target damage.
Each cell below gives sim-33 followed by sim-34. Requests cover the
whole playback. Birth counts stop at beat 220. Hits count direct
writer callbacks naming the shooter.

| Shooter and initial target layer | Requests through playback | Extra births through 220 | Hits | Last sampled HP |
| --- | ---: | ---: | ---: | ---: |
| URA0104 air | 12 / 12 | 12 / 12 | 12 / 12 | 356 / 356 |
| URA0104 land | 3 / 3 | 3 / 3 | 2 / 2 | 1492 / 1492 |
| URS0201 land | 1 / 44 | 1 / 40 | 0 / 0 | 1500 / 1500 |
| URS0201 air | 4 / 62 | 4 / 60 | 0 / 4 | 500 / 480 |
| XEA0306 air | 0 / 4 | 0 / 4 | 0 / 4 | 500 / 420 |
| XEA0306 land | 14 / 14 | 14 / 14 | 14 / 14 | 1290 / 1290 |

Use the [native requests](native-projectiles.tsv), [births](projectile-births.tsv)
and [health losses](losses.tsv) independently. Two births at beat 31
also appeared in hold. In the sim-34 URS0201 land attack the army-zero
count was three against one. Count the two [extra births](pools.tsv)
only as a group. Each additional birth had an update. One URA0104 land
projectile per edition has an update at creation only.

The sim-34 URS0201 readers published [six further births](after-cap.tsv)
after the live cap. Two pairs at beats 221 and 231 against land bring
the full playback excess to 44. One pair at 227 against air brings it
to 62. The request totals agree over the full playback. Selector
ordinals cannot connect individual calls to birth beats. The land
target of URS0201 took no measured damage.

UEA0107 [left the Air layer](target-layers.tsv) at sample 71. In the
URS0201 trial it entered Water with 500 HP. All four sim-34 callbacks
followed that sample, before the 480 HP reading at 72. This trial
does not establish an airborne hit. The URA0104 and XEA0306 hits on
UEA0107 occurred while it was still in Air.

Against UEA0107, URS0201 also used its main gun. The listed AA gun accounts
for three and 36 requests respectively. The remaining one and 26 used
cannon selectors. Each XEA0306 missile rack made one successful
projectile request on sim-34. Shared damage remains unattributed to
individual weapons and projectiles.

All seven [T100 keys](../T100/requests.tsv) occurred on autonomous
playback, as well as in separate induced cases. Each corresponding
sim-33 request failed. Each observed sim-34 request at these keys
resolved to the intended slot. Additional [consumers](consumers.tsv)
included projectile calls on all six weapon names and
`CreateEmitterAtBone` on the leg. Successful native calls from the
selector observer establish playback coverage. The writers directly
establish failed calls, protected returns, targeting and damage.

## Death and remaining faults

Every [death case](death.tsv) recorded eight hits, a kill at 32,
zero health at 33 and disappearance at 56. Seed 9821 reached the exact
right-leg string. It failed on sim-33 and resolved to slot 26 on sim-34.
The candidate then reached a missing left-leg name. States agreed again
from 98 onward. Scheduled checks still differed.

The [writer faults](writer-faults.tsv) and [observer errors](selector-errors.tsv)
leave these sim-34 failures open.

* URS0201 requested `Torpedo_L` after the target entered Water on both editions.
* Each XEA0306 rack reached its own `Muzzle02` after the first muzzle.
* URA0104 requested `Front_Left_Leg01_B02` on seeds 9821 and 9823
  and `Char04` on 9822. Seed 9824 had no such failure.

The final three [isolated controls](induced.tsv) passed their protected
return predictions. They receive no firing or damage credit. No model
change follows from these observations alone.

## Scope

See the [evidence guide](evidence.md) for qualifications, controls and
unmatched tails. Every startup failed the strict diagnostic check.
Only the matched profile exception qualifies. The first launch remains
rejected. Autonomous script faults remain failures.

Under [the decision rule](../../../FAF3840.md#decision-rule), S1
standalone reconstruction, S3 lobby and S5 exchange with an installed
peer are untested here. S2 has local pinned-engine evidence through
the stated caps. S4 has four measured differences between these
independent editions. Compatibility with a stock peer is inconclusive.
For S6 this record documents the inputs and measurements. It supplies
no independent clearance or distribution permission.
