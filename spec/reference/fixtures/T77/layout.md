# Emission test and trial layout

The script observations in the reference, the isolated substitution
and the full generated data each preserved all five streams. Nine
pairs appeared. Positions fell into six groups and every sampled
orientation was the identity. At tick 50 the height of the first
pair had increased by about 1.3 world units. The X and Z coordinates
of that pair were unchanged.

## Control response

Use the recorded gate selector indices 25 to 30 only. On our design
these six are direct children of the stationary base, with no children.
Leave all artwork and motion in place. Change the control origins and
their inverse binds, then check that vertex and triangle data are
unchanged. Test a symmetric indicator with X = 0.75 for odd controls
and −0.75 for even controls. From pair 1 to 3 use Z = 1, 0, −1 and
heights 1.5, 1.625, 1.75. Use the measured scale 0.07, dividing world
units by this factor before rounding to binary32.

Repeat the isolated intervention and the observer check. Use the
launcher position (16, 16, 80) as the origin. Subtract the indicator
offset at each recognized pair to determine the additional displacement
at the first sample. Test whether a fixed additional displacement
accounts for all the indicator and original generated readings
including their final binary32 rounding. Reject any proposal with
skipped launches or a changed tick, owner, orientation or ordering.

## First proposal

If the indicator confirms a constant vertical shift, use that shift
and the six groups of first projectile locations to lay out a pair of
parallel launch rails. Choose the X coordinates for each rail from
its repeated horizontal displacement and the height from the
corrected first sample. Choose the longitudinal positions of each
gate separately, including a small skew between the rails if observed.
A reference gameplay location gives a rounding interval. Use a simple
decimal within that interval. The authored metal and panels stay in
place. Do not move geometry to the observed positions.

Test the proposal in isolation on the original field and as part of
the generated provider. Keep new placement tests separate. Use the
same script and a launcher on a clear dry part of the independent
field at (51, 16, 106) with a 90-degree heading. Apply `Warp` to the
registered launcher at tick 5, before launches. Preserve order.
Observe the actual pose and trajectory, with and without a logger.
A failing placement is a limitation of the design. Never change
the recording or normalize a reading to make checks agree.
