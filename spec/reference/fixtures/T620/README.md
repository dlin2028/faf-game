# T620 · Mobile damage during movement and aim

Generate the [two scripts](../../../../tools/differential/mobile-hits.mjs)
with the [mobile damage contract](../../../changes/2026-12-31-mobile-damage.md).
Use the [paired runner](../../../../tools/differential/README.md)
on T113 flat with seed 9821 and limit 121.

```powershell
node tools/differential/main.mjs plan --family mobileDamage --out $cases
node --test tests/differential-damage-consumers.test.mjs
```

The [ordinary and observed recordings](reference.tsv) agree on
947 common markers. Each reader matches 122 live states and views,
three checks and stored reports and 30,685 ordered entries. All
14 [intervention reads](arms.tsv) have zero native mismatches.
Neither army has a terminal outcome.

## Measured requests

All [86 actors](victims.tsv) received four hull hits and survived.
Each of the [486 groups](groups.tsv) used two draws from the
[1,850 observed draws](draws.tsv). The [747 requests](consumers.tsv)
use their actual second draw minus one. No fixed list was active.
Each of the 98 numeric slots received at least one direct request.

| Unit | Requests | Unequal selected points | Unequal parent readings |
| --- | ---: | ---: | ---: |
| UAL0205 | 122 | 10 | 0 |
| XEL0209 | 116 | 16 | 0 |
| XSL0401 | 244 | 25 | 0 |
| URL0401 | 265 | 57 | 73 |

The [first difference](first.tsv) on sim-120 occurs on XSL0401,
entity 62 at script tick 19. Draw 156 selects Bottom_Claw at 23.
Request 9 is marker 790. The [first unequal X](observations.tsv)
is at 804, after readings of 0, 1, 6, 12 and 17. Preserve all
five aim readings, the walk clock and both claw angles. The
separate UAL0205 aim observation concerns weapon 2.

## Isolated comparisons

Each [layer](layers.tsv) changes only the listed generated files.
[Rest alone](disagreements.tsv) leaves 116 unequal readings.
Motion alone leaves 144. The small-unit pair recovers 26. The
XSL0401 correction recovers 25. The URL0401 correction recovers
130, including 73 parents. The combined layer matches all 11,790
probe markers and all 947 ordinary markers. No live state or
stored report changed. These differences concern attachment
placement at the request.

Use the [model and action identities](pins.tsv), [observed loads](loads.tsv),
[local inventory](controls.tsv), [selected rows](inputs.tsv) and
[motion samples](channels.tsv). For each serial, join [the clocks](clocks.tsv),
[aim readings](aim.tsv) and [controller sequence](controllers.tsv)
before composing the [parent stages](stages.tsv). Read the script
tick and measured time independently. Both claws use the same
local walk sequence before their separate rotators.

Reconstruction accounts for 2,794 of 3,002 path readings, including
all 181 discrepancies. For 208 unaffected readings on XSL0401 foot
paths, direct XYZ and forward match and final controlled WXYZ is
unknown. Keep these readings open in any orientation audit.
