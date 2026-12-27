# Selected mount effects on the first three creation fields

## Objective

T76 identified several comparatively simple inputs whose individual
substitution changed one or more entities. Identify the missing behavior
using world readings of the affected gameplay objects. Restrict this
test to the following measured relationships. Keep the other differences
separate.

| Recording | Candidate input | Gameplay entities to observe |
| --- | --- | --- |
| final1 | UEB0304 | The object parented by the registered factory 82 |
| final1 | XES0307 | Four collision beams whose launcher is the registered ship 81 |
| final2 | UAA0310 | The carrier's disabled beam and the late UAA0303 with parent 83 |
| final3 | URB4201 | Both objects whose parent is 67, only one of which identified a launcher |
| final3 | XRB2308 | The XRB2309 unit with ID 97 and its initially observed parent |

## Controls

Use the T76 reader, the original recording for each field, the same
packages and neutral profiles. Keep original content read-only in
private reference runs. Measure R and C separately. Verify each observed
run against the clean counterpart in all five recorded streams.
Check each case again under the individual model overlay. A result on
C is a comparison with the C12 candidate above sim-30. A result under
one overlay isolates that input in a reference scene.

Resolve entities by the previously recorded decimal strings and
match actor handles and launcher or parent on the current tick.
Use tick 5 at the end of the creation loop, tick 8 before move
orders, tick 43 after the aircraft first appears and tick 50 for
the scheduled check. Include the late aircraft only on the final
two observations. Report expired, self-parented or missing objects.
For the projectile parent on final3 confirm the launcher identity at
the earliest observation. Do not assume that it still exists later.

Measure only the affected gameplay entities and their direct parents
or launchers. Use the ordinary world position and orientation queries
without arguments. Record XYZ world coordinates and WXYZ orientations,
each with nine significant decimal digits. Read only the launcher's
public uniform scale if needed to convert displacement. Keep the
actors' own movement, heading and attachment state as controls. Do
not inspect any original model, clip, geometry, joint, mesh pose or
attachment index beyond actual interface use. Retain raw observations
and scripts privately.

## Evaluation

For the simple cases test whether the same centered root coupling
as T75 accounts for the behavior. For other cases distinguish a
different location, rotation, start time, owner or lifecycle. Require
an independent design before making control changes. Match all affected
entries without altering bytes of the independent artwork, changing
other entries or introducing a new script fault. Compare the whole
recording, both state and check output, the actual report boundary and
later samples. Require fresh gameplay checks for the carrier's existing
controls and report any regression. No observation on these short
fields establishes agreement on an original map or ordinary lobby
launch.
