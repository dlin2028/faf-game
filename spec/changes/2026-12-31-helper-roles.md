# T608 · Ferry beacons and immediate submerged replacement

Re-evaluate the 20 [T446](2026-12-30-ferry-route.md) and four
[T480](2026-12-30-submerged-orders.md) scripts in the
[T598 recordings](../reference/fixtures/T598/recordings.tsv). Keep the
original scripts, command order, seed 9821, fields, caps and comparison
rules. Use the screened helper measurements from the specification
review. Check each side independently. Require equal ordered markers,
live states, numerical checks, views, entries and results through the
cap. Credit probes only with a neutral ordinary comparison on both sides.
Keep post-cap differences, absent reports and strict verdicts separate.

## Origin beacon

Use the [measured carrier and beacon](../reference/fixtures/T446/probe-credit.tsv)
and [passenger paths](../reference/fixtures/T446/outcomes.tsv). Require a
loaded carrier and successful load, origin and destination orders. From
script tick 101 through 950 its two commands are 17 and 17. From 101
through 951 require one army-one beacon, always the same entity at
world XYZ (112,16,84), selected uniquely within eight horizontal units.
The four types are UAB5102, UEB5102, URB5102 and XSB5102. XEA0306 uses
UEB5102. Check native lane `e` by eight-digit hexadecimal entity ID
separately at beats 101 through 950. The [signed local rest pose](../reference/fixtures/T445/beacon-model.tsv)
describes slot 0. The script reads the unit's position, leaving a direct
slot read and live orientation unobserved.

Require the second scout's issued request to the selected entity at
140, queue type 22 and observed WaitForFerry from 141 to the measured
last wait, then an actual pickup during that interval. Check ordered
attachment and detachment callbacks, the declared seat and parent
chain, rider parent, cargo membership and attachment state. Waiting can
outlast detachment. Keep landing separate from destination delivery.
After a successful clear at 950 require an empty queue from 951 and
zero beacons from 952 through the last script frame. A selection of
`-1` can mean ambiguity. It cannot establish absence.

## Immediate replacement

For the [two T480 approaches](../reference/fixtures/T478/reference/T480-handoff.tsv)
require the held XRB2308 spawn in Water
at script tick 5, army one, XYZ (80,12,192) or (136,12,192), 9000 HP.
The position and WXYZ in the spawn marker are creation inputs. The
entry has no observed native unit row. Require exactly one distinct
XRB2309 at the same site, already present at completed beat 5 and
identified by the script's unique same-army lookup at tick 6, in Sub
with unchanged health. Check the successor's Sub layer and attack on
the actual spawned UAB0103 at tick 10 or 37 respectively. The marker
precedes IssueAttack. Require the script to continue through its health
checks and end with [a later observed target HP reduction](../reference/fixtures/T478/reference/T480-health.tsv).
No independent command or enemy presence row confirms acceptance.
The [sampled successor pose](../reference/fixtures/T478/reference/T480-placements.tsv)
and [signed firing paths](../reference/fixtures/T478/reference/T480-routes.tsv)
belong to XRB2309. No exact replacement instant or live source pose is
established. Preserve the earlier stale-handle failure.

## Report and rejection

Record only the helper's beacon or replacement role. This does not
exercise that ID's weapons, targeting, destruction or other declared
mechanics. Reject missing, repeated, stale, displaced, substituted or
ambiguous entities, a broken lifetime, a wrong rider, seat or order,
and a changed observation on either side. Test equal invalid inputs as
well as one-sided mutations. Older summaries lacking the new evidence
remain readable and cannot establish either role.
