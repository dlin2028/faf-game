# T503 · Further waterline reads during naval losses

Start with [T493](../reference/fixtures/T493/README.md). In the
paired naval runs, groups 180 and 181 on UES0302 still omit 48
and 45 channels. URS0303 groups 282 and 283 omit 23 and 22,
URS0201 group 272 omits 23 and XSS0302 group 448 omits 25.
All earlier live cases agree. A missing local channel is a
candidate until the pose is read. A read does not establish an
effect on live state.

Keep the T395 beach procedure, actor lab seed 9821, generator seed
395 and ordinary and observed scripts. Vary the prior scout count
to change the ordered random draws and selected control. At each
count use UES0302, URS0303, URS0201 and XSS0302 in that order,
ordinary before observer. Use counts 4 and 5 for the first set
and 6 and 7 for the next. These lie beyond the existing counts
for those four actors. Identify trials with the prefix water503,
followed by seed, count, unit and arm, separated by hyphens. Keep
the inherited position cycle, heading, kill tick and cap of 450.
A new ID must never replace a previous recording. Use the paired
admission and original-input checks of [T395](../reference/fixtures/T395/README.md).

Compare every computed state and check through the cap, stored
reports, views, ordered entries, marker order, first unequal field
and later rows separately. Require agreement of ordinary and
observed runs on common behavior before using a diagnostic. Compare
the selected action, timers, slot at each waterline query, observed
XYZ and direction, helper calls and sinking projectile creation.
For a difference trace the first contributing ancestor at the
observed time and distinguish a changed effect branch from an
unequal diagnostic. Preserve a matching control. Screen the minimal
local transforms, clock, stage and parent inputs before changing
an edition. Record exceptional results and unexercised controls.
