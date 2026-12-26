# T34 · Frozen F8 replay results

**F8 matches all 12 stationary trials and improves both model-only movement trials.** Across the 16 T30 conditions, no previously matching row failed against either F6 or F7. The unchanged generated walk still leaves 877 failed states. These results support F8 for stationary construction and identify the remaining movement failures. They cover T30 and T34 only.

| Conditions | Failed states F6 | F7 | F8 | Exact F8 states | Failed checks F6 | F7 | F8 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary, 12 | 985 | 570 | 0 | 2,472 / 2,472 | 14 | 7 | 0 |
| Movement with model only, 2 | 855 | 866 | 261 | 861 / 1,122 | 16 | 16 | 4 |
| Movement with F5 gait, 2 | 877 | 877 | 877 | 245 / 1,122 | 16 | 16 | 16 |
| All 16 conditions | 2,717 | 2,313 | 1,138 | 3,578 / 4,716 | 46 | 39 | 20 |

The two movement recordings each contribute twice. The 1,138 remaining state failures include 876 changed values relative to F6 and 883 relative to F7. F8 restored 1,579 states and 26 checks against F6, and 1,175 states and 19 checks against F7.

## Stationary and sparse observations

All 53 stationary checks match. This includes all three held stationary recordings. Neither F6 nor F7 matched the entire stationary set. Across the eight permitted T34 cases, all 80 F8 updates on beats 53, 54, 55, 70 and 100 match the stored reference. The original decimal signs, binary32 words and ordered update identities agree. F8 restores all 24 quaternion components still failing in F7, while keeping all position components exact. The comparison used only the earlier reference snapshots. No held or movement transforms are included.

## Remaining movement failures

The first failing state is still beat 55 for each movement condition. With the model alone, the ordinary movement recording differs through 182 and the held recording through 187. **Both model-only recordings miss checks 100 and 150.** All other scheduled checks match. Compared with F7, F8 restores the held recording's 622 newly failing helper updates and both differing whole-unit samples. All ordered entries outside the primary beam match F6 in every condition.

With the generated gait, the ordinary recording differs through 490 and the held recording through 495. Both miss every scheduled check from 100 through 450. All 16 of these check values changed relative to both prior models and still fail. F8 restores 296 ordinary and 295 held beam updates in the paired runs, yet each recording retains 626 failing helper entries and two differing whole-unit samples. No paired state or check recovers. All 121 events, 13,036 activity rows and 4,236 economy rows match the reference.

## Method and tables

The assessor verified the [frozen identities](tools.tsv), original recording and scene digests, previous reference and candidate observations, exact 5,334-entry registry, required reads and native status. Each [F8 condition](passes.tsv) used focus -1, the army 0 packet lane and the same inclusive live stop. The original T34 reference and F6 observer controls were checked without replaying the reference again. The assessor ran 55 F8 readers in sequence, comprising 16 clean runs, 16 ordinary observations, 15 supplemental ID passes and eight sparse packet observations. The ordered state, check, view and entry streams matched within each condition. There were 445 [warning lines](warnings.tsv) across all passes, including 60 checksum warnings. The same seven other warnings remain in each pass.

[Per-condition comparisons](deltas.tsv), [totals](totals.tsv), [changed entries](entries.tsv), [component flags](components.tsv), [scheduled checks](scheduled.tsv) and warning comparisons each distinguish F6 and F7. Their F8 measurements overlap. The held subtotal also overlaps the three test groups. Each schedule row records whether the earlier model failed, F8 failed and the two values differ.

Prior and next count failures against the original reference. Exact counts F8 matches. Fixed and gained count restored and newly failing rows. Both counts persistent failures, including those whose values changed. Direct adds fixed, gained and changed. Outside counts altered ordered entries outside the primary beam. The component flags use exact for matches in both arms, both for identical failures and changed for differing failures.

Run `node --test facts.test.mjs` here and `node validate.mjs ../../T30 ..` against the earlier T30, T34 and F7 tables. These checks validate screened records. Replaying native observations requires the private recordings.
