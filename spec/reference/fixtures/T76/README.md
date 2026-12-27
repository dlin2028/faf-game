# T76 · Isolating the remaining differences

**One of four short recordings now agrees through the full reader output with the C12 trial inputs.** The other three retain 2,169 differing updates on 48 objects through beat 60. Changes take effect as early as beat 5. These are local comparisons with the same scfa-re reader and different data providers.

## Controls and findings

1. Follow the [control plan](controls.md) and [observation protocol](protocol.md) on the four original [T06 recordings](../T06/runs.tsv). Keep the script, recording and field fixed for each ordinary control. Compare the entire state, check, army 0 view, ordered entry and registration streams.
2. In the [object measurements](identity.md), R is the original data reference, S is the independent sim-30 provider and C is sim-30 with the two generated [C12 inputs](../T75/recipes.md). C restored 620 of 2,789 differing updates through beat 60 and lost none that previously matched. On final1 another 288 updates changed to a third value. Both models were read on final4. Only UEA0001 was read on the other three fields.
3. In the [53 substitution tests](interventions.md), F means that same C control. On the first three fields, 15, three and seven selected files respectively reproduced the full difference in one direction and removed it in the other. These sets are sufficient for the measured effects. Smaller sets may suffice. Keep the overlays confined to the test environment.
4. Compare stored and computed checks separately. On final3 the reader computed a differing check at beat 50 and exited successfully. The recording carried only the beat 0 report. A successful exit alone cannot establish simulation agreement.

The [cross-check](links.test.mjs) ties the two generated file hashes and all five fixed final4 streams to T75. It joins the selected substitutions to the exact ordinary controls and reconciles every changed update by field, lane, object and beat, including 359 more after beat 60. Run `node --test spec/reference/fixtures/T76/*.test.mjs` from the project root. The public records contain measurements and identifiers. The private recordings and reference data stay outside the provider and repository.

Keep C12 separate from the [C32 placement trials](../T75/findings.md). Agreement on one recorded placement cannot establish agreement at a different heading or in a complete match.
