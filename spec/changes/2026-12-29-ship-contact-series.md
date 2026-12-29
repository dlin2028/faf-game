# T399 · Measured naval contact paths

Use the [variant generator](2026-12-29-sinking-variants.md), initially
the third window at planning seed 395, with 11 ordinary and observer
pairs. The sim-94 installation first differs in eight pairs. Sixteen
of 22 jobs have live differences, including 3,452 states and 68 native
reports. The three-scout XRS0205 pair selects group 345, already
identified in [S50](2026-12-29-air-steering-and-sinking.md).

## Isolate the action inputs

Use only positive, provider-qualified paired reads, with one death
choice per subject. Keep the measured clocks, parent paths, model
scale, generated names, sibling channels and independent geometry.
Use the signed input checks, reconstruction and ordering rules of
[T394](2026-12-29-air-steering-and-sinking.md) on each action.
If this variant lacks a root channel, append it at the first available
new index. Do not remove or move existing tracks. Append the other
new slots in numeric order.

First test each newly observed unequal root without a child change.
On the next run include only the contributing children whose observed
outputs or contributing transforms differ. Measure them before applying
any pitch or aim controller. Confirm the screened phase and slot.
If no child change is required for an actor, retain the first result.

| ID | Group | Frames | Duration bits | First unequal state | Additional slots to check |
| --- | ---: | ---: | --- | ---: | --- |
| XRS0205 | 345 | 801 | 41d55555 | 195 | none |
| UAS0201 | 103 | 1,001 | 42055555 | 161 | none |
| UAS0302 | 110 | 1,001 | 42055555 | 159 | none |
| UES0401 | 183 | 131 | 408aaaab | 15 | none |
| XSS0302 | 448 | 1,001 | 42055555 | 205 | 7 |
| XES0307 | 320 | 851 | 41e2aaab | 305 | 3, 7 |
| URS0303 | 282 | 701 | 41baaaab | 14 | 3, 4, 16, 18 |
| UAS0303 | 112 | 1,001 | 42055555 | 16 | 1, 2, 6, 8 |

On the retained URS0303 model, numeric slots 0, 16 and 18 resolve
to URS0303, Light_02 and Light_04 in the screened observation. No additional named lookup is inferred. Keep
the unmodified controls for XSS0303, XAS0306 and UAS0202.

For UES0401, action groups 186 and 187 supply equal constant root
corrections before 183. Applying both in that order reproduced all
155 observed positions. Applying one alone, neither, or placing either
after the death control reproduced zero. Preserve both existing opening
contributions. Group 188 has identity at the root and controls child
paths. A distinct opening action does not constitute a second death
choice. Record controller uncertainty separately on all other paths.

## Second pass on contributing children

The root pass reduced 3,452 live differences to 204. The eleven
active local corrections preserve those live comparisons and leave
seven different child points. In a separate run use the signed inputs
for the remaining measured descendants. XSS0302 slot 27 under 14,
URS0303 7 under 3, 8 under 4, 26 under 7 and 29 under 8, and UAS0303
3 under 1 and 4 under 2. Preserve the equal observed parent 14.
Assess the separate 5ff00000 entry on URS0303 at state 14 even when
all scripted point observations agree.

XES0307 at 18 requires slot 7 to restore the waterline decision before
comparing later samples. Without it, the fourth draw uses an integer
range of 50 through 200 and shifts later queries. With it, the first
slot 3 difference is at tick 29, read 14. The second is at 43,
read 29. Slot 6 inherits the first. Confirm both before and after
the slot 3 intervention.

## URS0303 emitter before the first water sample

After the seven child corrections all six focused jobs have equal
script observations, including 460 point readings. URS0303 still
first differs at state 14 on entity 5ff00000. The emitter is bound
to slot 20 Zapper_Muzzle through 1 Zapper_Turret and root 0.
The external factory attachment at 19 is a different entity,
50000001, and agrees. Keep it unchanged.

On group 282 test the measured slot 1 and 20 inputs in isolation
above the previous root and child set, then together. Preserve
the earlier slots and use ascending numeric order when appending
absent inputs. Do not equate diagnostic frames captured at states
15 and 18. Compare the two uninstrumented streams for the same
native recordings from state 0 through 450, including entity
5ff00000 at the kill tick. Require unchanged equality of all
observations as well as the subsequent checks.

Repeat the comparison against every original job, with the same
settings, field, orders, seed, runtime and cap. Preserve the earliest
operation, unresolved observations and post-cap differences. Recheck
older ship tests, including different actions on these same units.
For subsequent windows keep these acceptance rules and record the
selected groups, timing and observed slots before integrating them.
