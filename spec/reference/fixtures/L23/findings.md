# Stock playback matched twelve stored checks after resource registration

Two private scfa-re readers matched all twelve checks in the same [vanilla recording](../L08/README.md). They used the original installation's data, the exact historical producer profile and one verified recording. The normal player does not have this reader. This result does not establish compatibility with other recordings, the standalone data or a live vanilla peer.

## Isolating the change

All four arms used the same bytes and original recipe. [B](../L22/findings.md) is the previous diagnostic, which stopped with eleven mismatches. Each later arm changed a single engine facility. The [build and probe checks](verification.md) preceded the real-data tests. The operator verified the 21 private inputs, the recording, the recipe, the control executable and the selected reader before and after each run.

| Arm | Change from previous arm | Startup faults remaining | Stored checks matched | Published states | Process exit |
| --- | --- | --- | ---: | ---: | ---: |
| B | Original diagnostic | GetPreference, d3d_textures, ExecutePlan | 1 of 12 | 586 | 1 |
| S | Create the real default preferences in memory | GetPreference, d3d_textures, ExecutePlan | 1 of 12 | 586 | 1 |
| R | Register the native CPU texture prefetch facility | GetPreference | 12 of 12 | 583 | 0 |
| RP | Add the desktop preference getter | HasLocalizedVO | 12 of 12 | 583 | 0 |

S removed three profile notices. It reproduced every state and computed check, plus identical lane and Sync files. The order of disk operations changed, but their counts and multiplicities did not.

R resolved **one empty texture request**. The original unknown-type fault and later missing AI function were absent. Three AI searches appeared with five platoon templates, twelve builders and twenty-three base templates listed. The comparison recorded 190 more disk operations and no lost operations. The set of 3,778 registered blueprints and meshes and their order stayed unchanged. Every one of the 583 common state hashes differed from S, starting at zero. The opening simulation checksum was unchanged. The eleven later checks changed, and each now matched its recorded value.

RP called the preference getter once. The prior getter error disappeared and a localization error appeared. The trace gained eleven repeats of operations already present. Every state and check matched R. Its lane and Sync files were also byte-identical to R. One invocation of the getter did not remove all user initialization errors.

## Outcome and stopping rule

R and RP both recorded army 2's defeat at beat 378 and army 1's victory at 552 in the native Sync stream. Each produced 583 frames, 259,623 payload bytes and no desync notification. Both reported game over, no crash and a false ended verdict. Neither emitted a positive GameEnded field. Each retained two warning records, one script fault and one prop count. The earlier informational message about two mesh definitions was present in all arms.

The independent comparison includes beat zero and every fiftieth beat through 550. It cannot check the victory or any later gameplay against a stored value. There is no authenticated live result table for this recording. Beat 582 was the last observed state, three fewer samples than the original diagnostic's span. No missing states were filled in. Reading the last advance, consuming it and publishing a final packet are different observations.

## Reproduction

Follow the [experiment](README.md), [isolation amendment](isolation.md), [integration](integration.md) and [observational rules](audit.md). Keep the closed private inputs and results outside this project. After independently checking identities, call `await compareRuns(project, stock, { B, S, R, RP })` in [audit.mjs](audit.mjs) with the six absolute roots. Compare the result with the [screened receipt](comparison.json). The checker recognizes these observed results and rejects other behavior for independent review. It never launches a reader. The data-free tests run from the project root with `node --test spec/reference/fixtures/L22/*.test.mjs spec/reference/fixtures/L23/*.test.mjs`.
