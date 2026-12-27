# T84 · A stable interval before the move

All four [settled observers](settled-readers.tsv) qualified on the
[creation-heading fields](creation-heading.md). Both eligible objects
differed from their reference in position and orientation in the
owner's frame. The [earlier heading rejections](turn-findings.md)
stand. The new gate tests a later interval.

## What qualified

The owner and disabled object met the non-spatial checks at 5.
Each owner then retained exactly the same position and heading at
6, 7, 8 and the beginning of 9. The single object reading at 9
preceded every move command. All 70 move markers on final2 and 71
on final3 followed the gate. The usual tick-9 post-order events
remained intact. All 56 event ticks per pair agreed with the
[earlier activity](turn-events.tsv). URL0001 remained event-only.

The [placement checks](settled-outcomes.tsv) confirmed the requested
site and land height on each arm. Both owners faced the intended
quarter turn. The raw quaternion magnitudes differed slightly from
the directly rounded ideal. Each norm was within 0.000001 of one.
After normalization the components matched the requested rotation
at binary32 precision, allowing either quaternion sign.

## Functional differences

The table gives broad ranges for the magnitude of each discrepancy.
Each range applies both to the [first comparison](idle-findings.md)
and to the settled observation. Distance uses the length of the
difference in the owner's frame. Rotation uses the shortest angle
between normalized orientations.

| Object owner | Distance in world units | Angular separation |
| --- | ---: | ---: |
| UAL0401 | 0.1 to under 1 | 1° to under 10° |
| URL0402 | 1 to under 10 | Under 0.001° |

Across the two conditions, the displacement differences varied by
less than 0.00001 world unit for each object. The variation in the
relative rotations was below 0.001°. These are coarse comparisons of
the permitted idle gameplay readings. The two conditions also differ
in observation tick. The tiny URL0402 angle alone provides little
evidence for a separate angular correction.

## Verification

All four readers matched the corresponding accepted plain
[profiles](turn-streams.tsv) across all five files. The script,
recording, roster, file origins and warning checks passed. The
two final2 readers each reported a mismatch at 50 against the
original recording. Both final3 readers exited 0 with no stored
report at 50. Computed checks still differed between arms at 50
on both fields.

Run `node --test settled-evidence.test.mjs` here. No coordinates or
individual rotations are exported. The measurements leave moving
and active behavior open. The verification site remains reserved.
