# T38 · Movement comparisons

**Keep G0 for these recordings.** G1, G2 and G3 leave every previously failing state and check in place. None restores a beam update, a helper update or an earlier whole-unit observation. None meets the [selection criterion](README.md) for the larger replay tests.

| Recording | Walk with F8 model | Failed states | Failed checks | Failed beam entries | Failed helper entries |
| --- | --- | ---: | ---: | ---: | ---: |
| Ordinary | Original | 128 / 561 | 2 / 12 | 128 | 0 |
| Ordinary | Each of G0, G1, G2, G3 | 436 / 561 | 8 / 12 | 129 | 626 |
| Reserve | Original | 133 / 561 | 2 / 12 | 133 | 0 |
| Reserve | Each of G0, G1, G2, G3 | 441 / 561 | 8 / 12 | 135 | 626 |

Every generated walk fails on beats 55 through 490 in ordinary travel and 55 through 495 in the reserve. Checks fail every 50 beats from 100 through 450. The F8 model with the original walk misses only checks 100 and 150 in each recording. Each generated walk adds 308 failed states and six failed checks per recording relative to that model-only condition.

## What changed

G1 and G2 produce identical results across all nine measured streams on both recordings. Omitting the torso channel and holding it constant therefore agree on this test. Both alternatives change 128 ordinary and 134 reserve beam entries compared with G0. G3 changes 128 ordinary and 133 reserve beam entries. All of these entries still disagree with the original control. Each alternative changes the values of checks 100 and 150 in both recordings.

Only the beam update changes between generated walks. The two helper units still account for 626 failing entries on each recording. Two whole-unit first observations also differ from the original control per recording. No alternative changes the 20 creation and removal events, 3,077 activity rows or 1,062 economy observations across both recordings.

## Scope and checks

The [receipts](travel-receipts.tsv) identify the F8 model, reader, registry and four frozen generated walks. The assessor checked the supplied [variant identities](variants.tsv), including byte counts on the three new files. The leg-channel identity check belongs to the generated input preparation. These native runs confirm a read of the selected walk file. They cannot establish how each individual channel was used.

The assessor verified the original T30 and F8 recordings and saved passes, then ran G1 through G3 on ordinary travel before repeating them on the reserve. The 18 new passes used only the established T30 clean, army and supplemental ID scripts. The 18 saved passes cover the original control and both F8 baselines. Each arm matched its clean state, check, view and ordered entry streams through the original live stop. All readers used focus -1, the army 0 packet lane and the same 5,334 ordered registry entries. The seven non-checksum warnings per pass were unchanged. The new readers returned the expected mismatch status. No further spatial observations were taken.

* [Pass identities](travel-passes.tsv) use `control` for the original profile, `model` for F8 alone, and G0 through G3 for F8 with a generated walk. Read codes give model then walk, R for original and G for generated.
* [Per-recording comparisons](travel-deltas.tsv) and [totals](travel-totals.tsv) cover every pair of the five F8 conditions. Prior and next count failures against the control. Exact counts matches for the second arm. Fixed and gained count newly matching and newly failing rows. Both counts persistent failures. Changed counts those persistent failures whose values differ. Direct adds fixed, gained and changed. Outside counts changed entries outside the primary beam.
* [Ordered entry counts](travel-entries.tsv) include direct comparisons with the control. [Scheduled checks](travel-scheduled.tsv) retain all 12 checks per recording and pair. [Warnings](travel-warnings.tsv) compare each pass to the corresponding original control.

Run `node --test travel-facts.test.mjs` for portable checks. Run `node travel-validate.mjs .` here to cross-check the linked T30, T34/F8 and T38 records. Native reproduction requires the private recordings.
