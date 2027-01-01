# T632 · Automatic satellite deployment

Generate the [orbital pair](../../../../tools/differential/orbital.mjs)
using the [three launcher orientations](../../../changes/2027-01-01-rotated-launch.md).
Use the T113 flat field, seed 9821 and a limit of 110. Keep both
[original recording identities](reference.tsv) across all four
[comparisons](arms.tsv). Use sim-123 for the baseline.

```powershell
node tools/differential/main.mjs plan --family orbital --out $cases
node --test tests/differential-construction-motion.test.mjs
```

## First differences

The first unequal observed attachment is slot 1 X at script tick 6,
marker 37. The [first unequal live state](first.tsv) occurs at
beat 43. The scheduled check at beat 50 fails on both recordings.
Seven states and views, one check and 22 ordered entries differ
per recording. The ordinary arm has no unequal script markers.

The [launch observations](launch.tsv), [rider poses](rider.tsv)
and [controller clocks](clocks.tsv) resolve the socket at release.
Use the [local channels](channels.tsv) with the [binding table](controls.tsv)
and the [native measurements](native.tsv). Preserve the empty return
motion as well as the forward travel. See the [layer digests](layers.tsv)
for the isolated changes.

| Changed inputs | Unequal live states per run | Unequal probe markers |
| --- | ---: | ---: |
| None | 7 | 1,595 |
| Group 305, slot 5 | 0 | 1,545 |
| Six other channels | 7 | 50 |
| All seven | 0 | 0 |

Slot 5 alone restores the satellite's live trajectory. The combined
change matches 111 states and views, three checks and 1,933 entries per
recording, plus all 4,576 probe markers. Keep extra output after the
limit separate. In the [effect comparison](effect-arms.tsv), each
view has 24 calls and 522 emissions. The baseline has 18 different
initial placements. Restoring the other six channels addresses those
placements independently of the checksum failure.
