# T666 · Passenger leg placement during release

[T663](2027-01-01-incoming-landing.md) corrected live motion on both
riders by replacing just the upper leg tracks. Adding the two missing
upper-body tracks clears more target readings. A further 1,046 point
markers retain differences, first in forward direction at tick 274 on
XSL0001 and tick 260 on UEL0001. All occur on the upper leg targets.

The read-only placement review identified a second input to the
positioning controller. It reads composite knee and foot positions
before rotating the upper joints. Reproduce the parent chains before
testing a new transform at a hip. Include these paths in addition to
the declared targets. Do not add an orientation offset after the fact.

| Rider | Parent paths including root | Fold | Release |
| --- | --- | ---: | ---: |
| XSL0001 | 0,1,2,5,10,14,22 and 0,1,4,9,13,17,24 | 403 | 404 |
| UEL0001 | 0,2,8,13,23 and 0,3,9,14,24 | 149 | 150 |

Use the local words, scale, clock and digest rules of T663. Confirm
that rest poses, parents, track names and indexes still describe the
installed input. Apply changes to the existing independently generated
bindings by address. Keep the original order of all retained tracks.
Replace XSL0001 slots 5,9,10,13,14,17,22 in both actions and 24 in
the fold only. The release clip has no slot 24 track. Remove its
extra generated binding without removing the underlying point. Do not
fill the missing fold slot 1. For UEL0001 replace slots 8,9,13,14,23,24
in both actions. Use no other descendants.

In the first trial retain the T663 combined changes and update the
downstream channels on release only. The complete trial also updates
the folds. Verify each retained key and every new local word. Compare
against the unchanged baseline and T663 combined trial for both
[T663](2027-01-01-incoming-landing.md) and the [active laser](2027-01-01-sustained-landing.md).
Use a withheld change or an observed previous failure as a negative
control. Record which paths affect native state, actual weapon reads
and direction-only probe differences. Retain missing reports as
missing even if a repeat contains them. Reject a correction that loses
earlier checked transport or fire behavior.
