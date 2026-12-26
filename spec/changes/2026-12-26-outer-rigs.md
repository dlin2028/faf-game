# Outer Beacon effect and recoil controls

## Basis and acceptance

Use the [26 new selector hits](../reference/fixtures/T46/a29-targets.tsv) after A30 in the inventory. For every hit retain the [exact test and observed index](../reference/fixtures/T46/a29-model-queries.tsv). Verify the [28 prior pairs](../reference/fixtures/T46/a29-prior.tsv) against the earlier controls, including A30. Count [errors](../reference/fixtures/T46/a29-requests.tsv) by calls and keep ordinary misses separate. This A29 simulation hit its time limit at beat 28,000. Its 28,004 reader samples include three beyond the live sequence. It did not end and the final scheduled report is absent. A valid source must preserve these facts. See [the investigation](../reference/fixtures/T46/a29.md).

Use [sim-25](../forms/sim-25/edition.json) as the input design. Only the names, indexed slots and kinds of uses came from the controls. All mounts, poses, geometry and detail choices below are authored for our designs. Leave independent engine, map, package, blueprint, texture and animation inputs fixed. A name hit does not measure a pose, prove motion or ensure agreement with the reference.

## Passive points

Replace each indicated neutral Lug in the unit's level-zero design. Coordinates are absolute model fractions of the three dimensions, before parent subtraction. Give the new point an identity rotation, scale by the design dimensions and round to binary32. Use binary32 subtraction of the rounded parent's rest from the rounded point to get local translation. Keep a zero displacement at rest. No new barrels, controllers or surfaces arise from a passive effect.

| Unit | Slot | Parent | X | Y | Z | Purpose |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| UAA0203 | 8 | 4 | 0 | .188 | .152 | Second flash at the existing barrel end |
| UAA0303 | 4 | 0 | −.48 | 0 | −.28 | Port wing trail |
| UAS0202 | 13, 14 | 5 | .066, −.066 | .338 | .469 | Paired flashes at the bow gun |
| UAS0304 | 7 | 0 | 0 | .25 | .46 | Centerline launch |
| UEA0305 | 20 | 8 | 0 | .188 | .152 | Upper gun |
| UES0302 | 45, 47 | 20, 21 | .297, −.297 | .338 | .333 | Forward secondary flashes |
| UES0302 | 49, 51 | 25, 26 | −.297, .297 | .338 | −.007 | Aft secondary flashes |
| URA0203 | 1 | 0 | 0 | .005 | −.41 | Centerline plume |
| URA0302 | 4 | 0 | −.48 | 0 | −.28 | Port wing trail |
| URA0304 | 5 | 0 | 0 | −.09 | .46 | Forward release |
| URA0304 | 10, 11 | 3 | .297 | .188 | .152 | Share the two existing AA markers' common barrel |
| URL0208 | 7 | 0 | .31 | .002 | .32 | Right wake |
| URL0309 | 8 | 0 | .31 | .002 | .32 | Right wake |
| XAA0305 | 10 | 4 | 0 | .188 | .152 | Fourth central flash |
| XAA0306 | 2 | 0 | −.48 | 0 | −.28 | First wing trail |
| XRA0305 | 7 | 0 | 0 | .005 | −.41 | Centerline plume |
| XRA0305 | 9 | 4 | 0 | .188 | .152 | Upper gun |
| XSA0302 | 3 | 0 | .31 | .005 | −.41 | Right plume |

Values separated by commas correspond in order to the listed slots. A single value applies to both. Preserve every existing panel's place in the alternating sequence under the [panel rule](2026-12-26-panel-owners.md). Static parts on a converted joint move to the root. This releases six UAA0303 parts, four each on URA0203, URA0302, URA0304 and XRA0305 and six on XAA0306. URA0203 also has three at level one. Keep the lower level's two-joint limit and give slot one the same passive name and pose. Other passive conversions affect level zero only.

## Moving points

Use A29's four fresh slider hits from T46. Keep the two earlier UEL0205 sleeves. The names and indices are observations. The mounting, skinning and bridge design below are original choices relative to sim-25. Coordinates are fractions of each model's extents.

| Unit | Slider and name | Parent | Slider origin | Muzzle and preserved endpoint |
| --- | --- | --- | --- | --- |
| UAS0302 | 7 Turret_Back_Barrel02 | 4 | (0,.338,-.2197) | 14 (0,.338,-.163) |
| UAS0302 | 8 Turret_Front_Barrel02 | 5 | (0,.338,.4123) | 15 (0,.338,.469) |
| UAS0302 | 9 Turret_Middle_Barrel02 | 6 | (0,.338,.0163) | 16 (0,.338,.073) |
| XSL0303 | 7 Turret_Barrel_Recoil | 2 | (0,.65,.2366) | 15 (0,.65,.455) |

Keep each existing pivot's aim and housing. Locate the slider at the housing end, 58 percent of the distance to the muzzle. Give it neutral orientation. Reparent only that muzzle to the slider. Scale and round absolute rests before differencing for local positions. To preserve the previous composed firing point, subtract the slider's rounded local translation from the original muzzle's rounded local translation in the old pivot frame, then round the residual to binary32. Using the difference of absolute rests directly for the muzzle moves the middle composed Z by one float step. Keep the previous inverse bind at the authored rest point.

Bind each existing bore, front collar and light to its slider using the existing sleeve rule. Retain a single bore per gun. Leave travel to the native manipulator. Preserve all other joints, effects, clips, aiming controls and anonymous poses. Bind the ship's mast and cap to the root.

The ship's lower deckhouse encloses the middle gun. Replace the one painted block only for this ship with two side blocks at both levels. For each sign s use center (s×.162,.274,-.04), size (.196,.202,.405), taper .742, cut .19, shift (-s×.041796,-.04), root skin. The outer edges still run from ±.26 to ±.19292. This opens a central channel below the same bridge and radar.

Keep existing level-zero counts of 17 and 16. UAS0302 level one has 10 joints and keeps all three separate moving bores, without fine collars or lights. XSL0303 level one has only 2 joints. Retain its exact prior shape and root fallback through 7 to 2 to 0.

Check every listed parent, rest point, muzzle, mast owner and skin. Compare unaffected joints and parts to sim-25. Exercise a synthetic translation on each slider separately. Each bore and its muzzle must travel together, and its housing and other guns must stay still. Check that the exposed portion is visible at both levels. No synthetic travel is a claim about engine motion.

An independent geometry test samples the highest surface at x = .004 from overhead and from 45 degrees aft. Use the latter to check travel at the rear, where the radar partly occludes the gun from above. It compares shape instructions and tests authored geometry only.


## Test boundaries

* Compare the full build with sim-25 before any match. Expect exactly seventeen level-zero models and the lower levels of URA0203 and UAS0302 to change. Account for each new parent, released owner and surface. Reject unplanned pivot shifts, geometry or animation differences. Repeat the independent form encoding.
* Repeat all four [creation controls](../reference/fixtures/T46/a29-controls.tsv) with the new provider and independent read logging. Compare live file reads, exact lookup returns, registrations, errors and replay samples with logging on and off. Keep any prior disagreement with reference states visible.
* Reopen the sim-11 A29 and A30 recordings using the union of the T46 observed level-zero paths and any changed lower levels of those same models as an override, then the complete provider. Keep A29's prior limit distinct from an end. Check all live and extra states through the common interval, registrations, read origins, warning categories, actual reports and the first difference. Record any missing report without assigning an advance number. Repeat on a fresh A30 and a fresh extended A29 with all seats occupied, seed 4165 and default pacing. Never treat the earlier A29 cutoff as the goal for the fresh run. A time limit result is incomplete.
