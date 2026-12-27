# Project the moving air turret onto its support

In the [second carrier test](2026-12-27-second-carrier.md) a missile is
already in flight before the rear support finishes moving. Using the
settled height for each of its descendants left four unequal states in
[T113](../reference/fixtures/T113/method.md) case 28. Sloping the slide
alone left all four. Both changes affect one operating degree of freedom.

A specification reviewer verified the [input identities](../reference/fixtures/T01/pins.tsv)
and the selected weapon support, deployment and controller on
27 December 2026. The motion has a common projection in the YZ plane.
The parent origin is quantized separately from the child. Apply the
following independent model to the entire outward and return path.
Use the existing time base, angular controls, rail travel and Z offsets.
Leave slot 3 and all pickup points as before.

Let u = 2⁻²⁰ model units, s = 0.820843 and t elapsed seconds of the
opening. The shared distance d is 22842846u · max(0, 1−t).
Lower slot 5 by 0.8ud. For each of 17, 25, 57 derive the settled
absolute Z of its parent p and of the child z in model units.
Use the [binary32 composition](../reference/fixtures/T82/frame.mjs)
on the path 0, 5, 17, 25, 57 with unit scale, zero starting position
and identity heading. Use settled opening offsets before this calculation.
The rotations only have W and X components, so a rotated offset's Z
is 2WX times Y plus (1−2X²) times Z. Round after every product and sum.

Write y for the child's settled local height, N for nearest integer
with even ties. Use this new local height for the whole motion.

```text
u · (2 · (N((y/u − sz)/2) + N(sp/2) − N(s(p+d)/2)) + s(z+d))
```

Evaluate the projection in binary64 and round to binary32 on storage.
Check settled coordinates at d = 0. Reject a change in the end pose
or the order of tracks. The measured error on local Y across the
first second was below 8×10⁻¹² model units. This measures three
mechanical supports and gives no guarantee of exact continuous motion.
Never select a position from the replay or the launch time.

On the [fixed recordings](../reference/fixtures/T113/runs.tsv) compare
to the same ordinary reference playback as [sim-39](../reproduction/sim-39.md).
Require 221 equal live states and 1,644 equal ordered entries in case 28,
including beats 14–17. Preserve both 421-beat cargo runs, land attack,
both holds and every matching live entry in T114. Compare the computed
checks separately from the earlier writer's reports.
