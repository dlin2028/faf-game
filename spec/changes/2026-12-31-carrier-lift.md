# T604 · URA0104 loss during takeoff

## Contract

Start from the paired T444 carrier commands on the flat T113 field at
simulation seed 9821. Keep the original 500 tick window, hold fire, URA0104
as entity 1, UAL0303 as entity 2, load at script tick 10 and move over
water at 100. Use scout counts 9, 6, 11 and 0 in that order. Kill at 136
instead of 250. The case number 604 identifies the recipe. Reject other
scenarios, carrier or rider substitutions, scout counts and arm names.
Keep the two arms identical except for observation. Require each side to
agree with itself across arms on all live states, checks and ordinary events.

For the probe retain the existing per-read pose, order, random, water and
cargo observations. Before issuing orders at each tick 100 through 136
inclusive, sample carrier XYZ and simulation WXYZ and then XYZ and forward
XYZ at numeric points 0, 6, 42, 1 and 39. At each live carrier damage
helper entry record the current draw index, exact case-sensitive name,
resolved slot and scale. Record carrier XYZ and WXYZ and both clocks
(seconds, signed rate, duration or three absent fields). Sample the
resolved chain root first before forwarding the call. Preserve draw order,
arguments and return values. Use world units and the engine's binary32
values. Do not treat forward as a full orientation. Keep the uninstrumented
command arm independent of the additional reads.

## Decision and negative controls

Compare against the pinned FAF 3840 reference and sim-118. The 11-scout
case reaches slot 38 at tick 175 while open 192 and takeoff 193 contribute.
Use the actual water surface (12), local chain 0/6/23/31/38, XYZ and
helper order to test whether the side of the surface changes a lifetime
draw. Check the first subsequent unequal beat, scheduled checks, ordered
entries and both arms, including the three previously agreeing controls.
A slot-23-only diagnostic should recover the decision if that parent is
causal. It need not recover all orientations. Preserve the nine-scout
damage path and distinguish its pose differences from a live failure.

For a complete diagnostic, keep the existing group 193 duration, frame
count, clock composition, scale bits 3d75c28f, rest joints and existing
0, 6, 20 and 28 bindings in order. Drop only the extraneous binding on
slot 1. Append the measured takeoff locals at 18, 21, 23, 26, 29, 31 and
38 in numeric order. Resolve each selector against this model and check
parent and rest components first. Decode each screened XYZ WXYZ column
as one binary32 word repeated or one per frame, preserving signed zeros.
Verify interleaved little-endian component digests. Reject an existing
binding, wrong slot or count, nonfinite component or wrong digest.
Keep the mesh, other actions and generator independent. Do not patch
world positions, splash delays or the random stream. Require all arms
to match under the full change before promoting it. These measurements
do not qualify other carriers, timings or effect paths.
