# T355 · XEL0209 water entry, hold and release

Apply after the T349 corrected rest positions and hierarchy. Keep
sim-91 and all earlier outputs unchanged. This is an addition to the
simulation action inventory for later editions. It does not authorize
any visual content or code from the reference installation.

## Action and eligibility

T348 crossings-beach-a and crossings-beach-p both read the missing
`/units/xel0209/xel0209_afold.sca` once on the reference side.
Verify those reads and the recording identities before generating
the action. Group 306 for XEL0209 is the water action. Keep version
5, 51 samples inclusive, duration bits `3fd55555` seconds and
model scale `3d4ccccd`. The screened inputs give model-local XYZ
then signed WXYZ, in binary32 words. Validate the seven components
of every key against the channel digests. Expand a single column
value for all 51 samples. Reject other column lengths, changed slot
names or parents, missing measurements, duplicate slots, and clock
or source disagreement.

Use the existing generated bindings in this numeric order.

| Slot | Generated selector | Parent |
| --- | --- | --- |
| 0 | XEL0209 | -1 |
| 3 | Lug3 | 0 |
| 4 | Lug4 | 0 |
| 11 | Dust02 | 3 |
| 12 | Dust01 | 4 |

Slot 0 has a rest-valued channel. Composing its relative transform
changes low bits in the observed world orientation. Preserve the
channel even at phase zero. Leave slot 10 unbound. The other
unmeasured consumers stay open. Use the independent encoder's
ordinary channel layout, identity root and frame order.

## Test

Use the T348 driver with the T349 rest correction as the control.
The first water callback is at 73. Completed state 73 still has no
action. On 74 the first advance at +1 reaches phase 3. Advance in
binary32 by the rounded 0.1-second step. Clamp elapsed seconds
between zero and the measured duration, then multiply by the
rounded ratio of 50 to duration. Hold phase 50 at +1 from 90
through 240, including the return callback at 240. On 241 the
rate is -1 and phase 47. Keep the mask at zero phase on 257.
On 258 the action is gone. Script samples see the preceding
completed state.

Compose each observed interpolated local relative to inverse rest,
scale the translation, then join it onto the scaled rest pose.
Compose child with parent on the routes above, then check world
XYZ and the rotated positive Z direction at every read. The
control differs on 920 of the 1,795 readings from these slots,
starting at script tick 75. Match those 1,795 rows and preserve all
other readings, the dry shore and both walker trials. Verify that
the paired native streams still match. There is no known live
desync on this pair.

For a diagnostic intervention only, permit the one previously
missing path above in addition to the five frozen T349 files.
Require the exact new byte count and SHA256 of the independently
built action and a verified sim-91 base. Do not loosen ordinary
kit admission or the general diagnostic input policy.
