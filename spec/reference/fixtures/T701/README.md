# T701 · A reversal order on Syrtis Plateau

Use [the return order](../../../changes/2027-01-01-turn-at-shore.md)
with `shoreTurn`. [Both recordings](reference.tsv) match sim-130
through beat 520. Each [candidate](candidates.tsv) has 521 states
and views, 11 reports and checks, 12,968 ordered entries and zero
native mismatches. All 583 ordinary markers agree. The probe has
29,916 markers. Only measured attachment points differ. One warning
appears on each side. The [later output](tails.tsv) first differs at
539 and 540. Keep the [input identities](identities.tsv) and
[observed model and action reads](loads.tsv) with these results.

## Response to the order

The [clock and body trace](clocks.tsv) shows water at tick 178.
The move back at 187 waits while group 273 runs at −2. The ship
returns to land at 219. Group 273 plays at +2 from 220 and the
walk resumes at 258. Group 274 holds from 388. These actions use
one clock. No simultaneous playback was observed.

The ship stopped near (447.18143, 27.41478, 610.44092). Its XYZ
remains exact from tick 387. The orientation alternates between
two WXYZ values. Preserve them in order. The first trial accessed
discarded tower health. It is excluded. Both accepted arms keep
zero health at 322 and stop querying health after 325.

## Contacts and firing

The 123 [step callbacks](steps.tsv) cover all six feet. Six
callbacks in water at 216 made no position or terrain lookup.
The remaining 117 returned two effects on 110 calls and zero on
seven. The callback exposes the earlier body. Use the body indexed
by `poseBodyOrd` from the next loop observation with the phase at
the callback. This reconstruction fits the 28 hull, rear, front
and leg readings on all 123 calls. Using the earlier body fails
all 3,444. Treat controller order and computed slot rotations as
inferences. A forward vector alone leaves roll undetermined.

The [40 launches](weapons.tsv) include 36 aim readings, 22 returns
without a live projectile and 18 births. Keep [projectile motion](motions.tsv)
and [all 19 impacts](impacts.tsv) in order. Shot 40 hit the tower
at 321 and terrain at 324. Each ship muzzle matched. The tower's
muzzle uses the tower's own model. Controller-adjusted cannon
rotations remain unmeasured.

## Scope of the remaining difference

The [first difference](first.tsv) is at script tick 6, marker 57,
slot 2, X. The 2,949 unequal readings involve eighteen leg slots
during group 273. None occurs at a queried foot during a step or
a muzzle during launch. These discrepancies remain open outside
the sampled operations.

Join the [paths](paths.tsv) by ordinal to [selected stages](selected.tsv).
The selection includes all queried foot paths, ship launches and
first differences. The [measurement record](measurement.tsv) pins
the full private stage comparison. Other [operations](operations.tsv)
retain their marker indices. Decode each group of eight hex digits
as one binary32 word. Use the parent and scale in [controls](controls.tsv).
Calculate the local delta relative to unscaled rest, scale its XYZ,
apply it to scaled rest and compose with the evaluated parent.
A dash marks an unavailable value.

An unchanged ordinary replay also supplied [per-beat decal counts](decals.tsv)
through `--lane-sizes`. Both candidate recordings reproduced all
75 additions and the one removal. Compare the two columns directly.
Entity erasure is separate. The counts cannot identify a decal or
attribute it to a specific foot.
