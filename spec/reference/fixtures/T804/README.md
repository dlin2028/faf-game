# T804 · Product removal and the first two ticks of sight

Both [recordings](arms.tsv) matched [installed sim-132](readers.tsv)
through the cap at 250. Across both arms there were 502 live states
and views, 20,978 ordered entries, 12 computed and stored checks
and 860 markers. No army reached a result. Writer, reference and
installed reader each recorded one warning per arm.

Every producer created the expected [product](products.tsv).
The live pointer and a census of exactly one matching unit agreed.
The scenario removed it immediately. The post-disposal guards passed
and all three targets survived through the last sample at 248.
Use the window and tick to identify a unit. The first private check
reserved IDs beyond disposal and rejected valid reuse. The corrected
screen reads the same two original files. For example, entity 2 was
a product at tick 20 and a producer at 128.

## What the sight tests showed

In all five windows the [observer](observers.tsv) reported radius
four throughout the 18 active samples. The [sight changes](transitions.tsv)
were identical relative to creation.

| Ticks after creation | Target at 2 | Target at 6 | Target at 12 |
| --- | --- | --- | --- |
| 0 | unseen | unseen | unseen |
| 1 and 2 | seen | seen | seen |
| 3 through 17 | seen | unseen | unseen |
| 18 through 20, producer removed | seen | unseen | unseen |
| 21 through end of window | unseen | unseen | unseen |

No radar contact occurred. The first 15 samples for each target had
no contact. The [body intervals](bodies.tsv) are inclusive XYZ and
WXYZ readings. These observations cannot identify the source of
the two distant sightings or the cause of the earlier
[T803 loss](../T803/README.md). Keeping every sample, the far target
was seen in every window. **Zero of five** [windows qualified](closure.tsv)
under the stationary isolation rule. Both arms are [enrolled](enrollment.tsv)
with [no added coverage](exercises.tsv). The operation report remains
at 2,913 matched out of 6,133.

The first [between-arm difference](tails.tsv) is at 262 after the
cap. The [installed comparisons](comparison.tsv) first differ on
additional views and ordered entries at 265 for the ordinary arm and
268 for the probe. Neither has a strict match after the cap.

## Reproduction

Use [the producer procedure](../../../changes/2027-01-02-producer-sight.md)
with the [pinned inputs](identities.tsv) and the
[differential runner](../../../../tools/differential/README.md).
Use new output directories. Keep the earlier deployment recordings.

```powershell
node tools/differential/main.mjs plan --family producerSight --out $cases
node tools/differential/main.mjs run --cases $cases --work $work --kit $kit --pin $pin --bin $bin --out $out --logsync
node --test tests/differential-producer-sight.test.mjs tests/differential-land-sight-recordings.test.mjs
node tools/differential/operation-progress.mjs --through T804
```
