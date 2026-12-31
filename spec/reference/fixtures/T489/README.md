# T489 and T490 · External production

Use the [two schedules](../../../changes/2026-12-30-mobile-factories.md)
with the [T305 paired method](../T305/method.md). Generate the
`mobileStill` and `mobileMove` families. Split UAS0303 and UEL0401
into the pilot of each family. Keep the other five in that family's
second batch. Both arms must contain each ordinary and observed pair.
Reuse the private reference recordings by digest. The four groups are
listed in [trials](trials.tsv).

The seven [factory declarations](factories.tsv) use the measured
[local inputs](anchor-local.tsv) and [action paths](anchor-actions.tsv).
The [site results](sites.tsv) record the first product, production,
attachment and completion times. Each moving schedule issued the
move and factory orders, paused production and resumed it after
15 held ticks. Ten products stayed in cargo and four were released.
All 8,932 named owner socket samples matched.

## Isolated comparison

Compare the installed [sim-105](../../../reproduction/sim-105.md)
with a private layer changing only [the helper bind](../../../changes/2026-12-30-shared-factory-child.md).
Rebuild the shared level-zero UEA0001 model with the slot 1 local XYZ
set to positive zeros, keeping the root, child orientation, generated
name and surface. Its 87,704 bytes must hash to
`7ddf8834f3989a650425f0568ac0f798fef225e47bf4d7520a5726175ab76565`.
Use the layer manifest digest
`5f6b8ebaa416f23e2f82cecaf0d026eb4479c19c230bb9fe4acdd0fb01c68f17`.

| Compared for each arm | Sim-105 | Isolated |
| --- | ---: | ---: |
| Live recordings | 28/28 | 28/28 |
| Ordered script markers | 327,394/331,860 | 331,860/331,860 |
| Matching marker sequences | 14/28 | 28/28 |
| Matching numeric points | 233,580/238,046 | 238,046/238,046 |
| Strict recordings including tails | 0/28 | 0/28 |

Each arm matched 9,128 live states and views, 210 checks and
139,122 ordered entries. All 14 ordinary and observed pairs agree
on common behavior to the cap. There was no terminal result.
The last two trial columns count unequal tail beats for states,
checks, views and entries, in that order.

## What the observations establish

Each first difference occurs at script tick 5 on entity 3 slot 1.
The [pose ranges](poses.tsv) are inclusive and in script tick order.
Decode big-endian hexadecimal binary32 words. The first tuple is the
observed body XYZ WXYZ. The second is the common numeric slot 0 and 1
XYZ and forward. Compose each measured [local rotation](helper-controls.tsv)
with its parent in V2 order to obtain the last tuple. Check the
transformed positive Z vector against the observed forward. This
projection leaves twist unobserved. Keep the [helper audit](helper-audit.tsv)
separate from the owner's socket, which can settle at a different tick.

All twelve shared owners have the same unscaled local values at the
two numeric slots. Seven were exercised here. The hidden ZXA0003
holder was absent from the army census. No script established a
direct gameplay read of slot 1, the conditional damage path or a
change to a live outcome. A name lookup for `AttachPoint` would not
match `Attachpoint`. Preserve the generated name for this numeric test.
