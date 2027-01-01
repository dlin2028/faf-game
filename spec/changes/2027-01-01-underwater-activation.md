# T629 · Automatic underwater shots during activation

Extend T218 with a real underwater build on the water part of T113 flat.
Use seed 9821 and the same initial setup, supplies, raised construction
rate and commands in an ordinary and an observed trial. Issue a mobile
build for XRL0403 from URL0309. Require actual placement, completion
on Seabed and automatic acquisition. Put a UEB2109 in range before
activation. Preserve the normal layer, animation, weapon timing, target
selection, countermeasures and projectile creation.

Check every consumed simulation state, scheduled check, view, ordered
entry and common marker through limit 206. Check later output separately.
Compare the activation clock and body, root and slots 24 through 41 as
XYZ and forward, requested selector, target and aim, muzzle before
creation, projectile XYZ, WXYZ and return velocity. Retain requests
without a live projectile. Separate each launch request from its return
and distinguish script tick from completed state. Require ordinary
playback to establish any desync.

The structural leads are 17 direct launcher children of the root in
group 342. Change a channel only when actual use and unequal functional
measurements justify it. Preserve unrelated controls. Verify weapon
families separately, together, during the transition and following
completion.
