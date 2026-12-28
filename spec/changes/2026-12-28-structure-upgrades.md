# Structure upgrades under fire

Apply [V2.1](../v2/README.md#actions) to the six
[T221 upgrades](../reference/fixtures/T221/method.md).
Use the measured [action lengths](../reference/fixtures/T221/animation-timing.tsv)
and local controls below. The action files use unscaled XYZ
and WXYZ in parent space. A number holds through the action,
an array supplies one value per phase, and a null control
contributes nothing. Preserve active constants.

## Construction progress

Let the existing controller on the source structure create the
nonlooping upgrade at priority zero and rate zero. Its time
follows construction progress. At a script poll the time is the
previous poll's fraction times duration rounded to binary32.
Sample the fractional phase with the V2 relative composition
rule. Apply the upgrade after the opening or rotor. On completion
the source requests rate +1 before retirement. Interruption
disposes of its animator. The successor creates its own controls.

## Engineering pod

Use [XEB0104](../v2/actions/xeb0104-aupgrade.json) at scale .05.
Keep the tower's opening active. The upgrade drives root 0 and
B01 at 1 over 26 positions. AttachSpecial01 at 5 inherits from 1.
Use the simulation's pod flight, assistance and transfer behavior.
XEB0204 retains its existing opening and two sockets. A restart
can leave the previous contribution active at time zero.

## Shield target

Bind Shaft at 2 directly to root 0 at scale .2. Keep twelve
slots and the independent housing. Use the measured local
frames and drivers for [URB4202](../v2/actions/urb4202-aopen.json),
[URB4204](../v2/actions/urb4204-aopen.json),
[URB4205](../v2/actions/urb4205-aopen.json) and
[URB4206](../v2/actions/urb4206-aopen.json). Each has 41
positions. Only the first two vary Shaft translation. URB4207
uses the same root and Shaft rest transforms as URB4206.
Its own opening has no confirmed read.

Retain the local Z rotor. It starts at 30 degrees per second
with acceleration magnitude 5 degrees per second squared.
Enabling selects 10 degrees per second, disabling selects zero.
Use the controller's internal radians. Apply the relative
upgrade to the rotated Shaft. Allow the gun to read the
outgoing target on its final update before reacquisition.

## Checks

Compare the interrupted upgrade and all completed transfers,
including UAB2301 fire. Check the pod before assistance and
after transfer. Require matching ordinary states, checks,
ordered entries and views over each [recorded window](../reference/fixtures/T221/method.md).
Keep the existing AI, combat, transport, launch, map and long
replay comparisons. Do not use the case clocks to drive a model.
