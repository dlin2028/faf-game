# T396 · Aircraft contact with the water surface

The first differing S09 state on [sim-94](../reference/fixtures/T387/installed.md)
is 17,532. Both prefixes contain 6,164 ordered entries. Four projectile
rows (10700095 through 10700098) and entity 3040015a differ. No
XSL0401 walk action has opened yet. Exclude it from this intervention.

The only active water loop observes XSA0303 at numeric slot 5 under
root 0. The model has seven slots. Require the existing generated
selector Lug5 and keep its exact parent, the remaining six locals,
surface and scale word 3e2e147b. Use the V2 slot-5 local XYZ WXYZ
words in order, interpreted as signed binary32.

```
4004e51f 3f2edd9c 400a1e1e 3f3504f5 3f3504f1 00000000 00000000
```

Replace the earlier generated rest, regenerate dependent bind matrices
from the local hierarchy and preserve the independent geometry. Reject
a changed count, selector, parent, root, scale or unsigned sample.
No new action, query, particle definition or runtime hook is required.

With the observed body and offset, at water surface Y 17.5, loop 0,
the current point gives 17.438087463378906. The desired Y is
17.8845157623291. The signed depth (surface minus Y) changes from
0.06191253662109375 to −0.38451576232910156. The measured timer
goes from a shallow to an above-water decision. Its wait word changes
from 3f187040 to 3f0fa82f. The random cursor is 204 on the reference
and 205 on the earlier provider. Do not change the random stream,
hardcode a choice or add a tolerance at the boundary. Use the ordinary
consumer and test the resulting state and event order.

Check this single generated model as a diagnostic layer above the
pinned sim-94 installation. Require a positive read and compare the
complete S09 recording. Keep the first later failure and its actor
if one remains. Test the installed result with both air and naval
controls, the original S53 case and all previous regression windows.
Neither one boundary event nor one action open establishes parity
for other crash conditions, slots or orientations.

## Second selected point

Changing only slot 5 restores the first event. At state 17,558 the
same timer on 00500018 selects slot 4. Use its preceding body pose
and skin at loop 0.9000000357627869. Composing the new lower body
pose would measure a different operation. Under the same root 0,
retain the generated name Lug4 and use this signed rest, in model
units followed by WXYZ. Apply scale 3e2e147b once.

```
3f9d13d3 3f2ef154 40761e3f 3f3504f5 3f3504f1 00000000 00000000
```

Require Y 18.05499839782715 at the consumer, replacing
17.32653045654297, for water level 17.5. The above-water path
keeps cursor 345 and wait 3f6455c8. The shallow path, including
depth zero, takes another lifetime draw and gives 346 and 3f1e86c9
at this input. Preserve the offset and the ordinary timer logic.
Test both measured points and the full recording. The projections
for slots 2, 3 and 6 are hypotheses. Preserve their controls until a
consumer observation establishes the need for a change.
