# Separate pitch from the independent pivot positions

The fixed ship had four distinct object X values at tick 8.
Each earlier pair coincided. Q01 and Q02 separated their own
pairs without affecting the other pair. Q03 combined both
responses. Its positions matched at 8. After the ship turned,
two readings at 43 were high in X by three binary32 steps. The
other pair was low by four steps. Even the directions at 8
missed by a few steps. These effects can be tested separately.

## Calibration headings

Use the [T78 reserve procedure](../T78/reserve.md) on final1.
Append just one Warp for XES0307 at the end of creation after
the existing end marker, before observation and before orders.
Keep the script, four observed ticks, movement, other units
and all readers otherwise unchanged. Use XYZ positions
(10,12,222) at 0°, (11,12,222) at 90°, and (9,12,223) at
−90°. Use the XYZW tuple (0,sin(a),0,cos(a)) where a is the
heading multiplied by π/360. All three are calibration examples.
Check the actual heading, location and launcher identity at
5, movement at 43 and parent and enable status throughout.
Use the public values the ship actually reaches in the
calculation. Exclude a placement from inference if an object,
parent or launcher changes unexpectedly.

Run R and S31 on both the plain and observed scripts for each
site. Reopen the five files and verify that the added observer
has no effect. Compare the fixed-field reports separately.
Test whether the S31 prediction from the original site still
holds. Include both the ship and its four disabled objects.
All readings concern the same four gameplay objects in a
non-firing state. Do not collect an animation, movement track,
control pose, effect location, vertex, material or source data.

## Plan for revised independent terminals

Estimate lateral and longitudinal displacements from the
ordinary X measurements at the two perpendicular starting
headings, compensating for actual yaw and the existing
pitch. Each target value represents the interval halfway
to its adjacent binary32 numbers. Combine this information
with the fixed placement. Use the [binary32 engine formula](../T82/frame.mjs)
to test an independently authored set of terminals under the
existing traversing pivots. Compare positions and orientations
directly. Report infeasible constraints or remaining disagreement.
Do not choose values against a digest. Any new layout needs an
explicit written recipe, the earlier fixed and calibration
checks, and an independent placement before adoption.
