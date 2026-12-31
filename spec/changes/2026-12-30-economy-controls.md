# T491 · Hydrocarbon production and moving stores

Four hydrocarbon plants and four pairs of stores account for repeated
model or action differences on loaded paths in the T483 screen. Test
them on the same field with deliberately varied resource levels. Use
the T306 capability and economic measurements and the V2 control
inventory. Keep the reference arm private.

## Schedule

Use T305 flat, seed 9821 and a cap of 200. Create one completed plant,
one energy store and one mass store from the same faction for army 1 at
script tick 5. Use faction prefixes UAB, UEB, URB and XSB in separate
ordinary and observed pairs. Place IDs 1102, 1105 and 1106 at X 56, 112
and 168, respectively, Y 16 and Z 104. Separate the footprints to
exclude adjacency. Keep the commanders on hold fire. Record the observed
layer, completed fraction, stored amounts and ratios at every tick.

Take the current energy and mass and request the following additions.
Sample before each withdrawal and after each pair of requests. Distinguish
the immediate withdrawal from the later settlement of grants. Verify
the next-tick reading before using a requested value as a fill level.

| Tick | Energy | Mass |
| ---: | ---: | ---: |
| 12 | 0 | 0 |
| 32 | 3,000 | 150 |
| 52 | 20,000 | 2,000 |
| 92 | 6,000 | 300 |
| 132 | 0 | 0 |

Verify production of 100 energy per second on the plant and capacities
of 10,000 energy and 500 mass on the stores against T306. Include
commander production and capacity when interpreting the army readings.
Observe income, usage and requests separately. Give the resource
operation credit only when the corresponding levels and transitions
were actually exercised.

## Controls

Sample body XYZ WXYZ and every numeric slot's XYZ and forward at
script ticks 5 through 198. Include the following named lookups and
the parents on their measured paths. Inspect available plant clocks.

| Faction | Hydrocarbon emitters | Energy | Mass |
| --- | --- | --- | --- |
| Aeon | Extension02 at 14 via 13 | Side_Pods 1, Center_Pod 2 | B01 1 |
| UEF | Exhaust01 at 1 | B01 2 | Block 1 |
| Cybran | Exhaust01–04 at 4, 3, 2, 1 | Lift 1 | B01 1 |
| Seraphim | Exhaust01–03 at 7, 8, 9 | B01 1 | B01 1 |

The XSB1102 exhausts have a different parent path from its moving
loop controls. UAB1102 opens once. Check intermediate phases, holds
and cooldown after withdrawal. Distinguish baseline transforms, storage
controller offsets and inherited motion. Preserve the retained FAF
providers. Require exact functional measurements for each corrected
channel and use separate checks for signed rotation and observed
direction. Keep earlier scripts and rules unchanged.

Compare both providers and the common behavior of both arms. Report
the first differing actor, stage, slot, tick, component and current
inputs. Separate resource agreement, emitted calls if directly observed,
attachment differences, live states and checks, end conditions and tails.
Use a separate field and schedule for any adjacency claim.
