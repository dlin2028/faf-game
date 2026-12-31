# T610 · Damage effects at rest and on the move

Follow the [ordered trial](../../../changes/2026-12-31-land-effects.md).
Generate the family with
`node tools/differential/main.mjs plan --family landEffects --out <fresh-folder>`.
The [reference identities](reference.tsv) pin the schedule, cap, native
recording and observations. Use the pinned sim-119 reader and the
[paired runner](../../../../tools/differential/README.md). Verify baseline
and diagnostic [file reads](loads.tsv) before scoring any position.

In the [five comparisons](arms.tsv), both arms always match 181 live
states, four checks, 181 views and 2,436 entries. The first recorded
error in the probe is a point X at script tick 5. Across the
[measured calls](aligned.tsv), the original 35 unequal points
comprise 16 selected slots, 13 ancestors and six named lookups.
All 163 helper draws match. Five requests without a measured
position are counted separately.

| Changed input | Unequal ordered markers |
| --- | ---: |
| None | 35 |
| URL0402 exhaust model | 23 |
| URL0401 battery model | 12 |
| Both models | 0 |
| Both models with the T611 actions available | 0 |

Availability of the opening and activation files in the last diagnostic
does not establish a read. The [T611 test](../T611/README.md) forces the
relevant actions. Keep these differences separate from a live failure.
Post-limit tails differ. Run `node --test tests/differential-land-effects.test.mjs tests/paired-boarding-effects.test.mjs`.
