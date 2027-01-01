# T701 · Turn back during the shoreline transition

Use the [T642 generated field and launch positions](2027-01-01-generated-shore.md).
Keep both armies, initial orders and automatic fire. While URS0201
is changing from land to water, reverse its movement order. Measure
the layer, transform action, watched feet, effect callbacks and shots
as separate streams. The return order by itself establishes none of
the later transitions.

## Commands

Use match seed 9821 and field `syrtis`. Start the ship on land at
(451, 27.1796875, 610) at tick 5. Move to (451, 25, 632) at tick
50. Place UEB2109 in water at (446, 25, 630) at tick 148.
At script tick 187 before recording actor and health, clear the
ship's previous orders, issue a move to the spawn position and
record the new destination. Retain automatic fire. Continue through
script tick 519 and compare completed states through beat 520.

Use one ordinary recording and one observed recording. The first
ordinary attempt read discarded tower health after natural destruction.
Preserve that failed attempt outside the pair. Guard the health
query in both scripts. A destroyed target must never stop ship
sampling. Preserve the distinction between zero health and removal.

## Verification

Require script and recording identity, the same registry and map,
both movement orders and complete actor records in the same order.
Check layer transitions against body motion. Inspect the animation
clock at each launch and along both crossings. Record the contributing
parents of watched feet 33–35 and 40–42. Keep requested effects,
real contacts, decal additions and removals distinct. Measure
the exact positions, forward vectors and available XYZ and WXYZ
at the observed operations. Label reconstructed rotations and
unobserved decisions. Distinguish Lua XYZW from WXYZ.

Check all four weapon bindings, shot identities, launch origins,
projectile state, contact times, target health and disposal where
observed. Compare complete live states, every stored and computed
check, ordered entries and outcomes. Compare ordinary and observed
runs before attributing a discrepancy to the implementation. Report
later shutdown differences separately. A changed destination, failed
return, shifted impact, mismatched selector or missing callback must
be detectable. Stop after this pair if no overlap or play difference
is observed.
