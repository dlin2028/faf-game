# T498 and T499 · Commander attachment points

Run the [paired procedure](../../../../tools/differential/README.md)
with family `commanderSockets` and the [seven requests](plan.tsv).
Use the [T498 schedule](../../../changes/2026-12-31-commander-sockets.md)
and [T499 controls](../../../changes/2026-12-31-commander-controls.md).
All tests use the T305 flat field and match seed 9821. The private
reference reviewer measured the winning FAF 3840 definitions, four
models, four loaded walks and the operation calls in these recordings.
See [loads](sources.tsv) and [script and recording identities](identity.tsv).
The [seven paired reference comparisons](neutrality.tsv) agree over
8,047 live states, 166 checks, 94,702 ordered entries and 88 common
markers. Each command follows its same-tick observation.

| Comparison against the same recordings | Live | Ordered | Unequal points | Unequal launch points |
| --- | ---: | ---: | ---: | ---: |
| Installed sim-106 | 14/14 | 7/14 | 17,770 | 1 |
| Four revised models | 14/14 | 12/14 | 352 | 0 |
| Four models and XSL0001 walk | 14/14 | 14/14 | 0 | 0 |

The [two isolated layers](files.tsv) changed six parents and two
local rests, then restored the missing group 405 contributions on
slots 6 and 16. The first [remaining differences](first.tsv) after
the model changes occur on the first moving samples at ticks 854
and 1,854. Both affected runs have 88 such samples on each slot.
No trial changed a live state or check. None of the [comparisons](trials.tsv)
matched through both reader tails. The writer stop was deliberate.

## Reconstruction

Use the [eight model inputs](socket-rest.tsv) and [114 inclusive
walk values](socket-walk.tsv) with the existing sim-106 ancestors.
Take every tick in each [closed input interval](sample-inputs.tsv).
Decode binary32 values in XYZ and WXYZ order. Lua reports XYZW.
A zero duration is an unloaded animator. In active intervals use
seconds times the rounded quotient of last frame index and duration.
Start at the scaled rest and apply each interpolated track relative
to its unscaled rest using the V2 operations. Use the measured time
across wraps. The displayed rate alone does not give signed travel.

Heading is zero. Apply the negative half-pitch rotation about X to
14 and 15 on UAL0001, twice to 15 on URL0001 and once to 12 on
XSL0001. Preserve the [two intermediate rotations](pitch.tsv).
Both Cybran angles were equal on all 1,004 observations. Their
relative invocation order is unresolved. UEL0001 has no right
weapon pitch on these paths. Rotate the [scaled hatch displacement](slider.tsv)
by the current local orientation and add it to slot 12 only.
Compose each result on its parent, with the body at index −1.

For each [slot digest](stages.tsv), append 27 big-endian binary32
words per tick in order. Append the local frame before aim or
translation, the local frame afterward, the world frame, then the
observed XYZ and forward. Each frame uses XYZ WXYZ. The periodic
world rotation is computed. These 59 digests cover all 65,936
readings. The projected positive Z axis must reproduce forward.

[Additional probes](consumer-check.tsv) preserved 23,128 common
markers. They add [11 calls](consumer-calls.tsv) and 67 chain
readings. The left enhancement emitter on 27 and the tactical
[launch from 22](shots.tsv) are distinct. The actual projectile
at tick 1,444 matched the computed world XYZ WXYZ and returned
with zero velocity. This check ends at creation. It cannot settle
later acceleration, other weapons, independent pauses or outcomes.
