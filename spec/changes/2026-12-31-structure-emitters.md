# T622 · Damage emitters on opening and stationary structures

Use the [paired observer and screened measurements](../reference/fixtures/T622/README.md).
Start from installed sim-121. Use the T113 two-seat flat fixture,
seed 9821, cap 62. Place 145 complete structures at script tick 5
in generator order, on land at Y 16, initial orientation identity.
Both commanders and all victims hold fire. For each actor use
the opposing commander to apply four positive Normal hits at the
current position, nearest integer 12%, 24%, 25% and 24% of initial
maximum health. Keep the staggered times in the generator. Require
all to survive, the four health changes per actor and end at 61.

Use ordinary and observed arms. Preserve health, layer, fraction,
death, draws and descriptor order. Record requests immediately
before delivery, including numeric selector, actor, group, body
XYZ and WXYZ, elapsed seconds, duration, normalized time, rate,
aim and actual world XYZ and forward along every parent.
Convert Lua XYZW once. A sampled candidate does not establish
the slot passed to the emitter. Exclude UAB2108, XSB2108, URB2305,
XSB4302 and URB4302 from this operation only. Their fixed offsets
address the root regardless of the preliminary draw.

## Correction under test

Use the 47 measured numeric slots, existing independent labels
and local binary32 XYZ and WXYZ in inputs.tsv. Rebuild in parent
order. Check scale, recompute every affected rest frame and retain
the existing root. Use the signed phase and ordered controls in
the screened tables. Apply the action in local coordinates using
the V2 interpolation and scaled translation rules, then angular
controls and the parent transform. Compare full rotations where
measured. Keep calculated rotations distinct from observed forward.

For UAB2301, UAB2303 and UAB2304 append the 7, 5 and 8 tracks
in channels.tsv to groups 59, 60 and 61 by increasing slot. For
XRB3301 group 327 replace track 0 for slot 1, preserve the root
at track 1 and append slot 2. Slot 3 has no channel. Expand a
constant component across the measured frames and require the
local frame digest in XYZ WXYZ order. Keep the other five models
at rest for this operation. Do not add an action for UEB2305 on
the basis of its declaration.

Test the rest and action updates separately and together against
both recordings. Reject a substituted model or action, lost marker,
shifted draw, wrong parent, missing control, misbound or reordered
track, changed state, view, check, ordered entry, outcome or new
script fault through the cap. Record extra playback separately.
A wrong endpoint is a discrepancy at this consumer. Only an
ordinary unequal result can establish a simulation regression.
