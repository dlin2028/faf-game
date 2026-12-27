# Candidate selection for coupled entities

The two observers on the unchanged final4 field reproduced the clean states,
views, entry digests, registry order and scheduled checks byte for byte. On
tick 5 the script sees the entities before their first placement update. At
tick 50 it sees a positional difference for the disabled beam and a small
orientation difference at each step of the factory chain.

## Factory

At the same world positions and parent orientation, the authored helper
leaves the relative pitch of the two children equal. The reference shows
the same small change twice. Project the difference of the observed X and
Z quaternion components onto the local pitch axis of the parent. Compare
with the existing [civilian coupling](../../../changes/2026-12-26-civilian-mounts.md)
in the opposite direction. Use the existing centered independent helper
and compare scalar 1 with the adjacent smaller binary32. Keep its two
control slots, geometry and triangle order fixed. Leave translation at zero.

## Beam

Use the disabled beam's public world location relative to its parent.
Rotate the displacement by the inverse of the parent's heading to obtain
a local offset in world units. Check that offset on the same authored
field with the parent facing a cardinal heading before generalizing.
Vary only the authored emitter's offset or support and its pitch about
the X axis. Hold each distinct trial fixed for the entire recording.
Keep the public turret and barrel controls operational and keep existing
artwork and selectors. Do not choose different transforms by game time,
position, map, opponent or recording.

## Falsification

Change one design at a time. A change must remove the targeted entry
differences while leaving the other differences and unchanged lanes alone.
Check all parent and child observations on the same run. A match in printed
coordinates alone is insufficient. Compare the combined candidate without
script observation against the two native reports and all recorded states.
If a nearby candidate also matches, report ambiguity and test further
headings or record the limit. Use the [full procedure](README.md) before
publishing a new provider.
