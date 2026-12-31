# T590 · XEA3204 engine and exhaust

Use [the seeded controls](../T589/README.md) and
[the local recipe](../../../changes/2026-12-31-pod-left.md).
Compare installed sim-116, a disposable layer changing just
slot 3 under 0, then a layer also changing 6 under 3. Check
the [file identities](files.tsv), [selected provider](loads.tsv)
and [input digests](trials.tsv) before crediting a result.

| Profile | Unequal markers | Exact sequences out of six | First unequal call |
| --- | ---: | ---: | --- |
| base | 8 | 4 | 9822 at tick 111, direct 3 |
| engine | 3 | 5 | 9824 at tick 112, direct 6 |
| exhaust | 0 | 6 | None through the cap |

The [first field](first.tsv) is X in each affected recording.
Of the eight [differing readings](points.tsv), two are direct
slot 3 selections and three sample 3 on the way to 6. The other
three are selections of 6. Count [stages](stages.tsv) once per
marker and [uses](uses.tsv) by slot and role. The four-column
prefix of an effect point identifies its kind, victim, selection
and measured slot. Compare XYZ and forward in the remaining fields.

Each profile agrees on 5,406 live states and views, 114 computed
and stored checks and 68,412 ordered entries. The last profile
matches all 46,644 markers. On that profile T572, T575 and T576
also match 5,406 states, 114 checks, 63,964 entries and 42,356
markers. None of the 24 comparisons passes strict shutdown.
Extra views and entries remain after the cap. These measurements
establish pose differences under the probe. No live desync was
observed. Verify production separately.

Run `node --test tests/differential-pod-damage.test.mjs tests/differential-pod-seeds.test.mjs`
from the project root.
