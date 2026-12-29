# T402 · Previous launch socket on XEB2402

After the three [S50 naval corrections](2026-12-29-naval-alternates.md)
the first unequal state is 21,873. The reference and the diagnostic
provider have 3,558 equal ordered entries. A single previous pose
differs among 13,291 comparisons. The newly created 304000ef takes
its previous position from XEA0002 0040010d. The observed XYZ is
1753.0135498046875, 17.937236785888672, 938.0474243164062 against
1753.0042724609375, 17.937091827392578, 938.056640625. The current
pose already agrees. Check state 21,965 separately as the first
persistent mismatch.

Use the read XEB2402 1040002f launch socket 0/4/5. The first
controller is AOpen 304, 101 frames, seconds word 40555555. The
next is AOpen01 305, 51 frames, seconds word 3fd55555. Test the
previous and current socket independently. The second action is
already at phase 3 at the transient. A single current pose check
will miss the inherited position.

First apply only the screened 304 local transforms to root 0,
B03 4 and Attachpoint01 5. In a separate intervention add the
screened 305 inputs for 4 and 5, keeping its root unchanged.
Follow the [signed binding procedure](2026-12-29-air-steering-and-sinking.md).
Require matching numeric slots, selectors, scale, parents, signed
local rests and full ordered sample digests. Preserve other channels,
the generated hierarchy, timing, controller order and independent
geometry. Reject unexpected bindings or missing contributors.

Test the first intervention on top of the three ship roots with
the ordinary S50 replay. Require a positive action read, unchanged
earlier states and restoration of 21,873. Inspect 21,965 and later
observations before attributing a second difference to 305.
Keep all recorded failures, scheduled checks and final army results
separate. Do not change the unit creation or release code.
