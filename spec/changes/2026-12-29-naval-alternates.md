# T398 · Alternate water-death controls

The second [T395 window](2026-12-29-sinking-variants.md) finds four
new live failures through ordinary ship kills, including the observer
controls. Sim-94 matched only 4/12 live jobs, with 1,824 different
states and 36 unequal native reports. The second XRS0205 attempt and
UAS0202 match. Keep both as controls.

| Actor | Group | Frames | Duration bits | Kill | First live | First check | First point |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| XSS0303 | 451 | 1,001 | 42055555 | 22 | 22 | 50 | 26 |
| XAS0306 | 294 | 1,001 | 42055555 | 22 | 202 | 250 | 23 |
| UAS0201 | 102 | 1,001 | 42055555 | 13 | 138 | 150 | 14 |
| UAS0302 | 109 | 1,004 | 4205bbbc | 19 | 188 | 200 | 20 |

The first unequal ordered entry on XSS0303 is 50000001 at the kill.
For the other three it is 2ff00001 two ticks before observed
disappearance. Do not infer a common event type from a death clip
name or the depth. Check the full ordered output in each case.

For each confirmed ADeath01, replace numeric root 0 under parent −1
with its screened ordered translation and rotation. Retain the
existing selector, scale, rest pose, generated hierarchy, other clips
and the rest of the action. Match the signed digest, path and frame
count through [T394](2026-12-29-air-steering-and-sinking.md).
Reject a mismatched root, orientation sign or signed-zero sample.
Test this intervention on the original recordings. Confirm each path
was opened on both sides and the same variant was used in ordinary
and instrumented runs. Preserve any remaining differences at
non-root points for separate measurement.

## Three surviving probe differences

Correcting the four roots recovers all 5,412 live states and 120
checks. It leaves three different forward vectors among 1,051 point
observations. These are numeric waterline queries. Even the muzzle
observation here occurs during sinking. None of the three has yet
produced an unequal live state with the root fixed.

* On UAS0201 group 102, preserve the root. Add the signed local
  inputs at slot 9 (Projectile04, script 34) and 12 (Lug12,
  script 22), each under 0. Keep all unrelated inputs unchanged.
* On XAS0306 group 294, compare slot 17 Turret_Back_Muzzle03 at
  script 27, read 6. The observed period is 0.5 seconds with rate
  one through slots 0/2/4/17. The neighboring 18 observation agrees.
  Preserve the pitch control, 2, 4 and 18 for a one-channel test.
  Replace or append only 17. Do not count a predicted parent match
  where a controller obscures it. Require the probe to verify both
  body and world action results.

Use ascending numeric order when adding channels. Rerun the same
six pairs and reject losses in any prior passing observation.

## Additional full-match arm

On the T387 S50 run with groups 272 and 345 repaired, XRS0205
1048930 produces a wreck 107 beats late. The reference reclaim
at 20,626 has mass 259.20001220703125 at
(1343.74853515625, 9.91016960144043, 198.01858520507812).
The release follows at 20,627. The installed intervention creates
and releases at 20,733 and 20,734. If the narrow prefix confirms
ADeath01, apply group 344 with 801 frames and duration 41d55555,
leaving groups 345 and 346 intact. Verify both earlier contacts
and the separate 20,626 event. Keep checking through the final
result and retain a later failure if one remains.
