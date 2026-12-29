# T355 | XEL0209 water fold

Use the two T348 beach recordings and manifests pinned in loads.tsv.
Seed 9821 uses the T348 map, scripts and command schedule. The T348
reference mount order gives FAF 3840 priority over the original
archives. Both LOD0 and AFold resolve from units.scd once on the
ordinary run and once on the probe. Compare with beachD349, its
unchanged field followed by the T349 diagnostic overlay over sim-91.
The diagnostic model hash matches the T349 candidate. The action is
absent in that layer and sim-91. The reference reader SHA256 is
4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284.
These are capped local diagnostics.

## Functional input

Keep the T349 model bindings. Admit group 306 AFold with 51 keys,
duration 3fd55555 seconds, scale 3d4ccccd. Bind the five inputs.tsv
tracks to 0, 3, 4, 11 and 12 respectively. Root 0 is under the owner,
3 and 4 are under 0, 11 is under 3 and 12 is under 4. All five
rest transforms and parents match the T349 values. Expand singleton
columns in values.tsv across all frames and check the SHA256 of
each little-endian binary32 XYZ WXYZ sequence. Preserve the
quaternion signs and all actuator masks. The paired body pose is
unchanged across all 359 script samples.

Use the V2 interpolate and join operations. First join the unscaled
key with inverse unscaled rest. Scale the delta translation only.
Join that result with scaled rest. Join the resulting local with
the current parent world pose, starting with the body. The measured
post-controller locals equal these calculated locals at every
captured route slot. No additional controller is required on the
observed paths. Positive Z rotated by the resulting quaternion is
the expected forward vector.

The root track is classified rest. Keep it bound. Its key and bind
rotation are both 3f7fffff 33800000 00000000 00000000. Their relative
rotation is 3f7ffffe 00000000 00000000 00000000. Composing it again
with rest produces 3f7ffffd 337ffffe 00000000 00000000. Disabling the
track instead leaves the original rest rotation.

## Clock and transitions

The probe samples completed state n at script tick n+1. No fold
clock is exposed in the script. The native clocks.tsv gives direct
state readings. timeline.tsv gives the complete computed sequence.

- Water depth first exceeds zero at script 72. The Water callback
  is at 73. State 73 already has Water but no action.
- State 74 applies +1, seconds 3dcccccd and phase 40400000. Increment
  seconds by round32(rate times 0.1f), round to binary32 and clamp to
  [0, duration]. Phase is round32(seconds times round32(50 divided
  by duration)). Preserve fractional phase and the endpoint snapping
  in the V2 interpolation. State 89 has phase 48.00000762939453.
- States 90 through 240 inclusive hold phase 50 at +1. The Land
  callback is at 240, with state 240 already on land but still
  holding the last key.
- State 241 starts -1 at seconds 3fc88888 and phase 423c0000.
  State 256 reaches phase 1.9999916553497314. State 257 still applies
  phase zero at -1. State 258 has no active fold. All active current
  snapshots have the full 15-slot mask. The callback does not reset
  the sampled poses immediately.

## Reconstruction and checks

Use T348 probe prefixes through 92 and 262 advances. SHA256 values
are 952a401d9bfdb97e3f066b9addc253d96222f635fc1718c9be1e7652b1f13306
and e9688230cf3fd833f19e438ccff7a5bcb83c641926bda07209f08361a2c642d4.
They retain all original records through the cutoff and reproduce
the ordinary reference states there. Ignore settling after EOF.
Across 44 distinct native snapshots, current and previous local
poses reproduce the 440 route rows in stages.tsv, including measured
parent, local and composed world rotations. world.tsv compares the
full sequence by calculation with the script XYZ and forward
readings. Full rotations between snapshots are calculated.

All 1,795 reference and 1,795 T349 candidate point rows match their
respective models. The five slots differ on every script sample
from 75 through 258, a total of 920, of which 366 differ in XYZ.
The offline sensitivity table disables one input at a time.
Suppressing slot 12 alone leaves the observed world XYZ and forward
unchanged in this replay. However 15 native local rows differ from
scaled rest. At state 74 its XY is 3def71c3 bddea0b9 instead of
3def71c0 bddea0b7. Include this input. Releasing phase zero one state
early loses five points. Disabling the held interval loses 755.

The other-* tables are separate observations outside the five-slot
route. No track exists at 10. None of 1, 2, 5–10, 13 or 14 is an
ancestor of the five slots. Slots 1, 6 and 7 have other local
controller effects after the fold calculation. Their isolated causes
were not measured. No correction of those branches is justified by
the 920 point differences alone.

Both T349 beach replays already agree through state 365 on 366
states, eight checks, 366 views and 4,638 ordered entries. Preserve
those results, repeat the ordinary and probe runs, and require zero
marker differences. Retain the T347 steep-shore control where the
actor never reached water and no fold loaded.
