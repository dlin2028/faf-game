# T478 · Fixed anti-navy weapons

Use the [paired runner](../../tools/differential/README.md) with
the pinned FAF 3840 engine. Select all T306 base units without
a matched or different operation in [T466](../reference/fixtures/T466/operations.tsv)
whose primary weapon is an automatic anti-navy projectile on a
stationary Water installation. Expect nine distinct sources,
including XSB2205 with a second, defensive weapon. Resolve every
mount and parent path using the original case-sensitive T306
and V2 declarations. Reject unknown mounts, overlapping sites,
out-of-range targets and partial routes on the firing weapon.

## Orders and coordinates

Use the beach field and the existing firing harness. Place the
same power support on land at tick 5. Place a single held source
in Water at elevation 12 and Z 192. The target is a passive UAB0103
in the same layer, at X 104, elevation 12 and Z 192. Its target
slots are 6, 13, 33 and 54. Check the actual layer of both actors.
Order fire on this target only. Keep the enemy commander outside
automatic acquisition range.

| Family | Source X | Heading in degrees | Spawn target | Enable and attack |
| --- | ---: | ---: | ---: | ---: |
| coastal | 80 | 90 | 8 | 10 |
| coastalTurn | 136 | 35 | 19 | 37 |

Create one ordinary recording and one probe for each source in
lexical order. Preserve the tick 200 limit. Read target health
at ticks 21, 50, 100, 150 and 198, including the held interval
on the turn trial. A positive hit requires measured health loss.
An attack order alone supplies no weapon or targeting credit.
Keep defensive and offensive shots separate.

## Observations

Apply T342 runtime binding, sample all planned source routes,
and use the T450 target reader on each creation. Preserve
selector type and order, target entity and aim XYZ, source
and target position, WXYZ and contributing point XYZ and forward,
requested point, projectile identity, birth position, velocity and
tick. A direction does not determine roll. For any unequal point,
screen the actual parent chain including signed local XYZ and WXYZ,
scale, timing, holds and controllers before changing a provider.
Do not derive gameplay transformations from a visual similarity.

All common events, states, checks, views, entries and outcomes
must agree through the cap on each side and across installations.
Compare ordered probe events separately. Record missing layers,
targets, returns, launch or health observations and reader tails.
A passing target check does not exercise a silent countermeasure.
Keep both approaches separate so a heading or order regression
cannot be hidden by a successful first shot. Reject substituted
case fields even on replay of a generated plan. Use a wrong layer,
time or selector as a negative control.
