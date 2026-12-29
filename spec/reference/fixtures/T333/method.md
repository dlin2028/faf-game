# T333 · Direct damage and destruction

Use the [injury protocol](../../../../tools/differential/INJURY.md)
and [input rules](../../../changes/2026-12-29-roster-damage.md).
Select the two pilot groups without a roster seed. Verify the [four
jobs](pins.tsv) and the [streams](streams.tsv). Each ordinary and
observed pair agrees on 37 common events and all in-cap streams.
The installed sim-90 comparison covers 964 states and views, 20
checks and 8,492 ordered entries. After the cap there are 25 unequal
view rows and 100 unequal entry rows. No game finishes naturally.

All eight [actors](outcomes.json) start at full HP, fall to 40
percent at first damage and die on the second call. Removal follows
3 to 11 ticks later. Each callback sequence includes two damage
calls, death, wreck creation and destruction. Each site has zero
units and one reclaimable at tick 238. No monitored game call
requested a specific position selector. The point comparisons
are observer samples.

| Actor | First control difference | Affected script ticks | Unequal points |
| --- | --- | ---: | ---: |
| UEL0106 | Group 153 slots 1, 5 and 9 with 17 inherited | 56–63 | 32 |
| XSL0101 | Group 406 slots 4 and 8 | 56–68 | 26 |
| UEB1101 | Rest 0, 1 and 7 with 7 under 1 | 5–64 | 180 |
| UAB1101 | Rest 0 and 1 | 5–63 | 118 |

This accounts for 356 of 1,721 point readings. Join [sources](sources.tsv),
[paths](paths.tsv), [inputs](inputs.tsv) and [signed values](values.tsv)
to [local and world poses](controls.tsv). Repeat a constant component
for all frames, then interleave XYZ and WXYZ as little-endian binary32.
Apply the measured scale before composing the local transform with
its parent. Keep unbound slots unbound and retain the yaw control on
UEB1101. Tick intervals include both endpoints.

The [observer prefixes](observer.tsv) agree on the scored streams
through each stop. Saved frames confirm some poses. Other yaw samples
are inferred from direction and the single-axis constraint, with
nearby binary32 sine and cosine values checked on both providers.
At tick 18 two solutions survived and the saved transform selected
`3f7e743a 00000000 3de0bc62 00000000`. A world position and a forward
vector alone do not determine roll. [T334](../T334/method.md) extends
these comparisons to the eligible roster.
