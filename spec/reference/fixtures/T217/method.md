# T217 · First strategic launch

Use the T113 actor field, match and save from `40-urs0201-air-auto-34`.
Check the private script, recording and comparison stream against
[the trial identities](trials.tsv). The reviewers made two ordinary
recordings per case. The [read observations](access.tsv) distinguish
the four new actions from the existing opening and projectile inputs.
A separate diagnostic playback checked the same simulation outputs.

Keep the two commanders on hold fire. After five waits place the
launcher at (112, 16, 48) with identity orientation and an opposing
UEB1301 at (112, 16, 176). Wait three ticks for UEB2305, URB2305
and XSB2305, or 180 for UAB2305. Grant one round, enable the launcher
and order a strike at the opposing building. Let the simulation run
through beat 220, or 420 for UAB2305. This isolates the first shot.
It does not test the time or resource cost of ammunition.

Use the [timing records](animation-timing.tsv) and [launch events](launch.tsv)
to separate the projectile's birth beat from its first script observation.
The [socket samples](../../../v2/data/deployment.tsv) use script ticks.
Read the six hexadecimal words as IEEE binary32 world XYZ and signed
forward XYZ. Forward does not determine roll. A dash marks an unavailable
input. Channels in the [action files](../../../v2/actions/) use local
XYZ and WXYZ. UAB2305 keeps its construction action during launch.

For ordinary replay, use focus −1 and view army 0. Check all 5,334
registrations, each live state, check, ordered entry and view through
the inclusive stop. Discard later padding. See [sim-77](../../../reproduction/sim-77.md)
for the first installation that passes these trials.
