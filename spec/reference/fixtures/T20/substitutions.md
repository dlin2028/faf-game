# T02 isolated provider substitutions

The four generated unit models `uec1401`, `urc1401`, `uac1401` and `uac1901` account for all 13 differing scheduled checks in this comparison. Other inputs still cause differences in published state. Each claim here concerns the observed T02 starts through beat 75.

## Unit attachments

Use the T02 `cfunc_EntityAttachBoneToL` parent selector for each of these four models. Each resolves at slot 0. An empty extra mount on SCMP_011 left every state, check and army 0 packet unchanged. Substituting the corresponding generated 1401 model alone caused a family 5 update difference at beat 1 and a check difference at 50 on all 13 affected maps.

* On 12 of those maps, that one substitution reproduced the exact candidate check. SCMP_011 and SCMP_017 also reproduced the whole candidate state and army 0 view prefix with the one change.
* On X1MP_006, `uac1401` changed two updates at beat 1. The separate `uac1901` trial changed one. Each changed check 50. Together the models reproduced all three changed updates and the candidate check. A separate difference at state 62 remained.
* Substituting the companion 1401 effect model alone on SCMP_010, SCMP_011 and SCMP_017 produced no observed difference. Substituting the unit model alone on SCMP_012 and SCMP_021 also preserved the reference. File access alone does not predict a mismatch.

A useful follow-up holds the unit model and companion pair constant, changes only the unit's orientation on new terrain and observes the entity at creation and the next beat. Check for orientation-dependent update differences across repeated starts. The existing digest cannot isolate a transform component.

## Hidden startup difference

On SCMP_006, substituting only `uaa0310` reproduced the candidate's initial unfocused state. The remaining 75 states and both scheduled checks agreed with the reference in that trial. Substituting only `uea0001` left all 76 states unchanged. The additional army 3 projection of the two complete providers showed two changed unit entity updates at beat 0. Its isolated `uaa0310` trial reproduced both updates. Army 0 and army 1 first saw changes on beat 38 in the complete comparison. These later differences remain separate.

## Grouped props

On SCMP_007, SCMP_020 and SCMP_033, substituting either the generated groups or their child models alone changed the expected number of initial prop updates. Neither set alone reproduced all those values. Together they matched every candidate state, check and army 0 view packet. SCMP_004 retained the reference with its generated groups.

SCMP_020 illustrates the risk of a partial repair. The group-only trial differed at scheduled check 50 in two fresh readers. The separate child-only trial matched the reference check. The combined trial also matched that check, while 31 published states still differed from the reference.

At beat 1 on SCMP_018 the combined prop inputs reproduced the 14 changed prop updates. The generated `uac1401` separately reproduced the one changed family 5 update. Together all three sets reproduced the whole candidate prefix in the recorded channels. Omitting the child models still changed 15 updates but lost the exact values.

## Unit creation timing

Substituting only `ual0001` reproduced every shift in [the eleven affected pairs](timing.tsv). It matched the candidate's army 1 unit and projectile creation IDs and beats from beat 50 through 75. On SCMP_012 and SCMP_023 the substitution reproduced the full candidate prefix. On SCMP_029 some other record content still differed at the first affected beat. Substituting only `uel0001` on SCMP_012 and SCMP_023 left the reference unchanged. The `ual0001` trial on SCMP_002 also retained the reference. Test the army 1 commander's builder controls before changing the common simulation clock. This comparison does not isolate one controller.

## Reading the trial table

[The 57 trials](substitutions.tsv) span 26 starts. For each trial, prepend a fresh directory containing only the indicated generated sim-5 models to the unchanged private reference mounts. Preserve virtual paths. Use the original T02 recording and the [same reader procedure](README.md). Verify a data operation for each substituted file. Use the indicated army for the projected view and keep focus at minus one. For army 3 also run fresh reference and full candidate projections on SCMP_006. Nineteen substitutions returned exit 1 with one native mismatch each. All others returned 0. All produced the complete live prefix.

| Change | Generated inputs |
| --- | --- |
| `empty`, `thirdRef` | Empty additional mount for army 0 or army 3. |
| Unit ID | Only the corresponding unit's `_lod0.scm` model. |
| `thirdTrial` | Only `uaa0310`, viewed by army 3. |
| `unit1401`, `unit1901` | The single matching unit model ending in 1401 or 1901 read on this start in T02. |
| `bothUnits` | The two indicated unit models together on X1MP_006. |
| `extra1401` | The sole 1401 companion model in the T02 effects data reads on that start. |
| `groups`, `groupsAgain` | All T08 group models appearing in T02 data reads for this start. The latter is an independent repeat. |
| `groupA`, `groupB` | First or second such model in T02 access table order on SCMP_033. |
| `children` | T08 child targets for these groups, restricted to T02 data reads. Replace the terminal `_prop.bp` with `_lod0.scm` and deduplicate. |
| `groupKids` | Both the group and child sets. |
| `mix`, `allThree` | Groups and the 1401 unit, without or with the child set respectively. |

A dash in a first-difference column means equality through beat 75. Compare with the reference unless the heading ends in `_vs_candidate`. The table counts changed states and projected packets by beat. It counts changed entries and records their types at the first differing view beat. `match_candidate_changes` is yes if every key changed by this trial at that beat has the candidate's value or absence. The candidate can have additional differences at the same beat. A dash in this field means no changed entry to compare. The last three columns show the first differing beat relative to the complete candidate for each channel separately.
