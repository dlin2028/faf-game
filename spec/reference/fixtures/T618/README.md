# T618 · Structure damage points

Generate the [schedule](../../../../tools/differential/socket-schedule.mjs)
and apply the [test and correction procedure](../../../changes/2026-12-31-structure-damage.md)
on T113 flat. Use the [paired runner](../../../../tools/differential/README.md)
with the [reference identities](reference.tsv) and installed sim-120.
Keep native recordings and reader output private.

```powershell
node tools/differential/main.mjs plan --family structureDamage --out $cases
node --test tests/differential-damage-consumers.test.mjs
```

All [ten reads](arms.tsv) match 111 live states and views, three
checks and stored reports, 9,869 ordered entries and 432 common
markers. Both armies remain unresolved. The probe preserves the
common observations and adds the [ordered inputs and responses](observations.tsv).
Post-limit surplus views range from one to six. Each contributes
92 ordered entries. Retain all strict failures separately.

## Selected points

The [43 structures](victims.tsv) took 172 hull hits. Only 171 band
callbacks were observed. At tick 9 entity 43 lost 456 HP without
a band callback. Keep all [479 script draws](draws.tsv), including
286 within [132 damage groups](groups.tsv). On UAB2305, UAB4302
and XSB2305 the first slot draw was unused. Each of the [22 fixed
offsets](offsets.tsv) used a further draw and the actual request
selected root 0.

The [first discrepancy](first.tsv) is on UAB1104, entity 2 at
tick 13. Draw 92 selects variant 2. Draw 93 returns 11, selecting
slot 10. The [effect](consumers.tsv) is at ordinal 269. Its first
unequal point occurs at 275 after exact readings of slots 0 and 1.
The opening clock reports 0.8 seconds at phase word 41000001.

| [Intervention](layers.tsv) | UAB1104 of 103 | UAB2204 of 104 | Fixed of 22 |
| --- | ---: | ---: | ---: |
| Installed sim-120 | 93 | 42 | 0 |
| Both rest corrections | 61 | 31 | 0 |
| UAB1104 with motion | 0 | 42 | 0 |
| UAB2204 with motion | 93 | 0 | 0 |
| Both with motion | 0 | 0 | 0 |

Counts are unequal [requested points](requests.tsv). The combined
intervention recovers all 2,978 marker rows, including 716 position
and direction observations. No contributing parent reading changes.
The 135 placement discrepancies affect XYZ and forward direction.
The probe does not measure twist independently. No state error or
change to a random draw is demonstrated.

## Reconstruction

Use [file identities](pins.tsv) and [actual reads](loads.tsv)
separately. Join [clock observations](clocks.tsv) and [intermediate
stages](stages.tsv) by serial. Recompose the [19 selected controls](inputs.tsv)
using [the contributing parents](controls.tsv) and the [18 motion
sequences](channels.tsv). The [shared binding check](shared.tsv)
preserves the absence of extra UAA0310 matches. Slot 9 on UAB2204
remains unobserved. Do not infer its placement from this trial.
