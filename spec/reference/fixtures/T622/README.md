# T622 · Structure damage requests

Generate both [scripts](../../../../tools/differential/structure-hits.mjs)
under the [damage specification](../../../changes/2026-12-31-structure-emitters.md)
and use the [paired runner](../../../../tools/differential/README.md).
Run T113 flat with two seats, seed 9821 and limit 62.

```powershell
node tools/differential/main.mjs plan --family structureHits --out $cases
node --test tests/differential-damage-consumers.test.mjs
```

The [ordinary and observed recordings](reference.tsv) have 1,451 common
markers. Each arm matches 63 live states and views, two checks and
17,337 ordered entries. The ordinary game stays in sync throughout.
The probe resolves a placement discrepancy at the moment of damage.

## Read order

Each of [145 structures](victims.tsv) takes four hits. Join the
[group sequence](groups.tsv), [draws](draws.tsv) and [1,124 requests](consumers.tsv)
by their recorded serials. The [first discrepancy](first.tsv) occurs
at script tick 9 on UAB2301, entity 17. Request 3 selects slot 5.
It is [marker 1,052](observations.tsv). The draw, selected slot and
health agree. Compare the individual [clock](clocks.tsv) and
[controller order](controllers.tsv) at the call, including holds.

The [3,445 world readings](stages.tsv) cover the selected slot and
its ancestors. Sim-121 differs at 605 selected points and 16 parent
readings. Preserve each numeric slot, its resolved parent and scaled
local rest transform in [the input table](inputs.tsv). Compose the
measured [action channels](channels.tsv) with those transforms
in parent order. Verify the [source identities](pins.tsv) and
[observed loads](loads.tsv) for each participating model and action.

## Isolated changes

The [four pairs](arms.tsv) use the same recordings. Across nine models
[rest alone](layers.tsv) leaves 277 unequal readings. Motion alone
leaves 498. The combined correction matches all 12,479 probe markers,
including all 3,445 world readings. [Unequal readings](disagreements.tsv)
include both direct and inherited differences. These counts measure
placement. They do not establish any change in the live outcome.
