# T34 · Frozen F7 results

**F7 improves stationary construction and introduces a movement regression.** It restores 415 stationary states and seven scheduled checks. On the held movement recording with the model alone, it adds 11 failed states and 622 failed helper updates. The F6 model therefore remains the safer choice for that condition.

| Conditions | Failed states F6 to F7 | Exact F7 states | Restored | Newly failed | Both failed and changed | Failed checks F6 to F7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary, 12 | 985 to 570 | 1,902 / 2,472 | 415 | 0 | 570 | 14 to 7 |
| Movement with model only, 2 | 855 to 866 | 256 / 1,122 | 0 | 11 | 630 | 16 to 16 |
| Movement with F5 gait, 2 | 877 to 877 | 245 / 1,122 | 0 | 0 | 855 | 16 to 16 |
| All 16 conditions | 2,717 to 2,313 | 2,403 / 4,716 | 415 | 11 | 2,055 | 46 to 39 |

The two movement recordings each contribute twice. Four previously exact recordings stay exact. Reverse recovers 327 states and six checks. Shift recovers 87 states and one check. Both are now exact. The third held stationary case recovers one state. No condition adds a failing scheduled check.

## Movement

In the held model-only movement case, the first new differences are two helper updates at beat 182. IDs 2 and 3 account for 310 and 312 newly failing entries respectively. Two first whole-unit samples now differ at 183. The beam already differed for part of the same interval. Eleven additional states fail from 485 through 495 inclusive. With the generated walk, both F6 and F7 fail on the same 626 helper updates in that case. The other movement recording retains its prior set of failed observations under both gait choices.

All 121 events, 13,036 whole-unit activity rows and 4,236 economy rows match the reference. Across the five held conditions, states improve by one and regress by eleven. No held samples are included here.

## Sparse construction comparison

The observer reused the earlier [eight T34 calibration scenes](../findings.md) and the same five beats. F7 restores all 38 position components and 21 of 45 quaternion components that differed with F6. The remaining 24 quaternion differences also change value. The commander stays exact. All 80 F7 updates are present. Beat 53 remains exact.

* Turnplus and turnminus differ only in qx and qz at 54, 55, 70 and 100.
* Oblique differs in qx and qz at 54 and 55, then qx and qy at 70 and 100.
* Reverse and shift now match throughout the sampled set. Front, idle and power remain exact.

These observations describe the published transforms. They do not identify a private control or the cause of the helper differences.

## Verification

The [tool identities](tools.tsv) pin the approved F7 and F6 models, unchanged F5 walk, T30 reader, T34 observer and registry. The assessor reused the same 14 recordings and verified the original live intervals, scenario and script identities, previous reference and F6 passes, model and walk reads, ordered 5,334-entry registry and scheduled checks. No reference run was added. Each F7 pass used focus -1 and packet army 0.

The [pass identities](passes.tsv) cover 16 clean runs, 16 army observations, 15 supplemental ID observations and eight sparse packet observations. Each reproduced its own clean state, check, view and ordered entry streams through the live stop. The 55 readers all returned the expected native status. Each emitted the same seven non-checksum warnings as its corresponding previous run. [Warnings](warnings.tsv) counts 505 warning lines, including 120 checksum warnings across repeated F7 passes. The comparison counted each condition once in the results above.

[Per-condition differences](deltas.tsv) and [totals](totals.tsv) use the [T30 stream identities](../../T30/f6-findings.md). Prior and next count F6 and F7 failures against the reference. Exact counts F7 matches. Fixed and gained count restored and newly failed rows. Both counts persistent failures. Changed counts the subset where F6 and F7 also disagree with each other. Direct equals fixed plus gained plus changed. Outside counts altered ordered entries outside the primary beam. The held subtotal overlaps the three test groups. [Entry changes](entries.tsv) list direct differences by update ID. [Component flags](components.tsv) use the same classifications, with exact denoting agreement of all three arms and both denoting unchanged failures.

Run `node --test facts.test.mjs` in this directory. Run `node validate.mjs ../../T30 ..` to verify the linked T30 and T34 tables. Repeating the native tests requires the original private recordings.
