# T609 · Construction bots and the UEF pod anchor

Use [T605](2026-12-31-mobile-builders.md) group 7 without changing any
orders, builders, supports or products. Generate `mobileHelpers` on T113
flat with seed 9821 and cap 360. Append the screened observation after
the four lane samples at script ticks 5–358 inclusive. Keep the T605
scripts byte-identical. Check the [T609 script identities](../reference/fixtures/T609/reference.tsv).
This is a local test of helpers, separate from Neroxis acceptance.

## Ordered links

Expand [builder](../reference/fixtures/T609/builder.tsv) and
[link](../reference/fixtures/T609/links.tsv) intervals inclusively.
After each builder census check the unique pod, its anchor when live,
then the three bot array entries in index order. Distinguish absent,
disposed and live references. Compare entity, type, army, layer,
physical parent, attachment, owner and creator fields, focus, guard,
pause state and queue independently on both sides. Validate the
[completed native lifetimes](../reference/fixtures/T609/native.tsv)
by hexadecimal entity ID in lane `e`. Script and native clocks differ.

* URL0301_combat #5 builds URB1101 #11 in lane 3. It appears at 14,
  progresses at 16 and completes at 38. From 15 through 37 URA0001O
  #12, URA0002O #13 and URA0003O #14 identify #5 as spawner, guard #11
  with command 15, then focus #11 from 24, 23 and 24 respectively.
  Guard and focus clear at 38. Require the return thread through 72,
  move orders from 41 and the observed interruptions. Only #13 remains
  at 55, now in array entry one. It disappears at 67. Native last beats
  are 53, 65 and 53. Track by entity across compaction.
* UEL0301_engineer #4 builds UEB1101 #10 in lane 2. It appears at 14,
  shares focus with UEA0003 #7 from 16 through 29 and completes at 30.
  Read #7's guardDummy from 7 through 358. Require ZXA0003 #8 with
  physical parent #7 and Attached false. The pod's physical parent
  changes from itself to #4 at 57 while still Air. It reaches Land
  and matches owner slot 19 at 58. The anchor follows the pod's body
  with +0.25 world Y. Their orientations differ.

## Probe and admission

Use the [ordered controls](../reference/fixtures/T609/controls.tsv).
Compare [body XYZ and WXYZ](../reference/fixtures/T609/poses.tsv),
[arm readings in radians](../reference/fixtures/T609/arms.tsv) and
[slot XYZ and forward](../reference/fixtures/T609/points.tsv) as signed
binary32 words throughout the sampled ranges, including holds. Sample
the two builders on their T605 paths. Read helper slots 0 then 1.
For each bot compare Muzzle_01 to numeric 1 on the same tick. Root
heading then negative pitch drive the bot arm at precedence 5 with
limits ±180° and ±90° and 360°/s. Use measured dynamic points. A rest
projection cannot replace them. A forward vector leaves twist unknown.
The probe does not expose helper arm clocks, intermediate controller
states, actual beam creation reads, individual work shares or RNG draws.

Keep all T605 work checks, including shared focus. Compare the full
ordered markers and live streams through the cap. Credit only the
observed bot or anchor role, with probe credit conditional on identical
common markers and live streams across arms on each side. Keep tails
and absent reports separate. Reject a swapped identity, wrong parent,
unfocused guard, lost native tick, incorrect compaction, missing
anchor parent, changed signed point or mismatched named read. Retain the first
unequal tick, field, entity and selector. Do not credit construction,
damage, destruction, combat or general attachment compatibility from
these helper roles.
