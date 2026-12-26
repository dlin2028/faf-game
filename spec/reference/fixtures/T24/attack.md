# T24 · Carrier combat and the remaining update

Two generated variants differed in the logical mount of Center_Muzzle
only. This change affected entry 50000000 without changing the two
additional units. The reported parent of the first unit is 50000002.
These IDs require lossless decimal text. Do not convert them through
the engine's single-precision numeric Lua path.

On synthetic, level ground choose one stationary opposing target using
the ordinary T06 registry. Place it under or near the hovering test
carrier in a fresh field. Freeze the positions, headings, target and
timing before measuring. Include a no-target control and off-center
cases in range. Allow the same ascent and settle time. Record autonomous
fire separately. If needed issue one ordinary attack through public
commands at a fixed time on the same target. Do not change weapons,
build status, damage, movement constraints, range, fire state or
invulnerability to force a result.

Measure public whole-unit motion, orders, damage beats, health and
destruction, public projectile creation if present, state, views,
entity digests and scheduled checks. Compare all observers with the
corresponding clean readers. Separate the two generated mount controls
and the ordinary reference provider. Ensure the intended attack
remains observable despite other weapons or target death. Report
inconclusive targeting or multiple possible causes explicitly. Do not
observe non-unit transforms, beam origins, muzzle directions, endpoints,
bind coordinates, geometry, poses or model internals.

Only propose a motion change supported by gameplay effects. Retain
previous discrepancies if the experiment does not identify a functional
difference. Do not tune to a digest or vary coordinates to find an
entry hash. Recheck startup, independent holdouts and the T20 control
after any new design.
