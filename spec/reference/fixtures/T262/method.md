# T262–T283 · Active contacts in sim-88

Use [T246](../T246/method.md) for the original command streams,
writer, reader, ordered packages, map and reference state identities.
The changes in [sim-88](../../../reproduction/sim-88.md) address
specific controller inputs. Compare the [signed recipe](../../../changes/2026-12-29-passenger-controls.md)
to [sim-87](../../../reproduction/sim-87.md) and to the reference.
Ordinary replay comparisons use complete installed editions. The
additional observations here use diagnostic overlays or truncated
recordings to identify a cause. They cannot establish a game result.

The specification team inspected the reference providers read-only
and supplied the functional readings. Use the existing
[model and scale resolution](../../../v2/attachments/roster.tsv),
[slot identities](../../../v2/attachments/controls.tsv),
[action declarations](../../../v2/attachments/actions.tsv) and
[channel hashes](../../../v2/attachments/channels.tsv) for the
corresponding assets. No art, executable, game script, raw recording,
process memory or private profile is needed for implementation.
The generated geometry, unrelated motion and surfaces remain
independent. The comparison tables retain only selected measurements.

## Interpretation

* A reference row is from the 3840 providers on the pinned reader.
  In paired files, pilot, watch and berth labels are local overlay
  results for the indicated experiment. Match the unit, selector,
  body, clock and saved pose first. A missing packet or poisoned
  prefix is inconclusive. Discarded observers do not contribute.
* A signed transform has local XYZ then WXYZ. Positions in model
  units are multiplied once by the effective scale. World transforms
  are derived from their listed inputs. XYZ, positive-Z direction,
  body poses, selected numeric slot, sampled lifetime, projectile
  release and commands are checked against direct readings where
  present. Reconstructed intermediate orientations and compatible
  controller solutions do not establish a unique solver.
* Use binary32 after each primitive operation in
  [the evaluator](../../../v2/evaluate.mjs). An overlaid clip replaces
  an existing virtual path. The engine controls registration, weight,
  masks and time. Use the last published pose when a callback sees an
  earlier phase than the saved clock. Always compare the first changed
  state with the prior and next update. A dash denotes no supplied
  value or no binding. Use the table header to distinguish them.

## Carrier and rider

In A02, [UEL0106](A02-9063-controls.tsv) retains a fold at zero
before walking. Apply the fractional walk over that pose at 0.
Use the held local on 1, 5, 6, 9 and 10. Aim the torso about Y.
On each forearm, apply negative pitch about X then yaw about Y.
[Compatible arm solutions](A02-9063-arm-solutions.tsv) can resolve
to the same world vector. Check both branches through 17 and 18
and both [projectile births](A02-9063-launch.tsv) at 9063. Then
check the [staging orders](A02-10551-orders.tsv) at 10551.
UEB5202 needs eight [controls](A02-10551-controls.tsv). Compare
the four aircraft orders with the earlier pilot that lacks them.

In [T263](../T263/transfer.tsv), compare UAA0107 seat 5 and
UAL0202 anchor 9. During the lift at polls 13292 through 13299
normalize the preceding rider quaternion for the sampled body.
Use the current body outside that interval. The linked solve begins
at 13300. Convert the computed world anchor back to the rider's
own frame, retaining roundoff. For seat rotation (w,x,y,z) and local
anchor (a,b,c,d) use the following four left-to-right sums.

```
 wa + xb + yc + zd
-yd - wb + xa + zc
-zb - wc + ya + xd
-xc - wd + za + yb
```

Rotate the negative local offset by the unnormalized product
and add seat XYZ. Normalize the product with the reciprocal
length using W,X,Y,Z order. Check the next rider body on all
12 recorded transitions. Position in only one update or the
final army result cannot establish attachment compatibility.

[T264](../T264/priority.tsv) covers the additional eligible
riders. Retain exact case and the existing sorted resolution
of duplicate names. [T267](../T267/changes.tsv) identifies
additional platforms and seats. XSB5202 uses six pod parents.
Check the [fractional samples](../T267/fractional.tsv) on
controller paths through the selected seat. Preserve the
[excluded inputs](../T267/exclusions.tsv) separately.

## Active targets

[T266](../T266/method.md) already established the left arm
differences at A22. Apply the two controller inputs to 10 and 14
and repeat all 154 readings, including the destroyed pose.
[T268](../T268/steering.tsv) distinguishes the XSL0001 builder's
moving muzzle at 11 and 20 from the attacker target on 7. The
bomb uses a different target ordinal. The corrected pilot carries
A01 past 8099 to the independent [T270](../T270/stages.tsv)
sinking comparison at 8964.

In [T271](../T271/stages.tsv), URL0106 holds its fold at zero
after detachment. Use 0, 3, 6 and 9 through walk and aim.
Check the [two births](../T271/births.tsv) and the
[omission controls](../T271/ablation.tsv) for A40 at 7186.
A40 does not demonstrate the same held fold on URL0107.
In [T273](../T273/stages.tsv) the seated UAL0106 turret instead
holds the terminal key. At 5198 three A50 launches were previously
one tick late. Use the heading and pitch for the same saved tick.

## Sinking

The release of a ground unit can enter the same effect route
as sinking aircraft and vessels. The layer, lifetime branch and
order of random draws affect gameplay even without a firing event.
Keep the cursor for the complete update distinct from an individual
effect's draw count. The chosen point determines the branch.

| Observation | Sample | Consequence |
| --- | --- | --- |
| [T270](../T270/stages.tsv) | URS0203 root in A01 | Floor crossing restores the wreck |
| [T272](../T272/reads.tsv) | XSS0103 slot 5 in A52 | Waterline choice precedes two changed bot paths |
| [T274](../T274/waterline.tsv) | XSS0103 slot 7 in A49 | Use the prior pose at the submerged effect |
| [T275](../T275/waterline.tsv) | URA0103 slot 9 in A14 | Height above 17.5 skips the lifetime draw |
| [T276](../T276/waterline.tsv) | XSL0201 slot 3 in A20 | Follow barrel 2 and draw a lifetime at depth zero or greater |

T283 verifies [the 162 changed mixed-provider comparisons](../../../v2/attachments/mixed-88.tsv)
against the unchanged packages and the 72 generated changes. It
retains matching earlier pins and resolves 41 otherwise unavailable
checks. Fourteen match, 12 have no binding on either side and
15 lack a measured channel in the generated provider. Unverified
reads on other units, other action overlaps and game settings
remain open.
