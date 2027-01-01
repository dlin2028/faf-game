# T717 · Foot contact while turning after a transport release

Extend the [T612 contact test](2026-12-31-boarding-contact.md)
to the [T699 Seraphim release](2027-01-01-seraphim-release.md).
Keep the pinned generated Syrtis Plateau terrain, seed 9821,
URA0104 and XSL0301 start positions, resources, held fire and
load and unload coordinates. This is a scripted map mount.
The ordinary service workflow is outside the test.

Use the detach callback tick D as the origin for both schedules.
At D+1 order a move toward (334,198) in XZ. Clear that order and
turn toward (310,198) at D+5 in the early case and D+9 in the
late case. Use terrain Y at each destination. Clear orders and
stop at D+80. Check cargo at 377. End observations at 379 and
cap at 380. Run each command script first without instrumentation,
then with diagnostic hooks. Record actual terrain heights and
motion before interpreting slope or direction changes. Never use
a nominal detach time to schedule a command.

T699 found the final held frame 75 of group 424 at D+5 and the
end of group 425 at D+9. The added movement may change the timing.
Observe the complete body XYZ and WXYZ, the walk and transport
clocks including zero, holds, signed rate and missing handles,
and world XYZ and forward at each script tick. Sample the same
points on attach, detach and entry to OnAnimCollision. Use the
declared watch paths 0/1/3/8/10 (Left_Foot) and 0/1/4/9/11
(Right_Foot), preserving slot order. Check the actual walking and
transport contributions against [T700](../reference/fixtures/T700/README.md)
and the screened walk for group 426. Use exact available local
positions and rotations, including fractional phases. Track
controller order independently of the displayed playback rate.

At callback entry record the selector and reported local contact,
then capture natural GetPosition, footprint and Lua random requests
inside that call in order. Each wrapper must forward once with its
arguments and results preserved. Track the sampled terrain below
each foot separately. A script poll, an interpolated crossing or an
exhaust event does not establish a collision callback. Count absent
callbacks, native draws and unknown controller details as unobserved
where applicable.

Compare the original writer and reference reader, then the installed
sim-131 provider. Repeat after the sim-132 change. Require identical
ordinary inputs on each pair, check neutrality against its probe,
and compare every live state, view, ordered entry, stored and
computed check, marker and outcome separately. Report the first
affected field, selector and tick and any strict tail differences.
Reject a changed delay, reversed slot binding, missing contact,
changed command site or missed draw. A difference confined to a
pose or an effect cannot establish a live desync.

Sim-131 produced 23 and 29 Land callbacks against zero and one.
Use the separate T700 landing and arm interventions on the same
sim-131 installation. Keep the walk unchanged. Compare the exact
callbacks, both position reads, tread parameters, intervening
motion and clocks. A recovery confined to the landing intervention
would implicate the leg and exhaust controls as a set. Verify on
the installed sim-132 build without an intervention.
