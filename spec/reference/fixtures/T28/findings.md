# T28 · Model substitutions change reclaim timing

The generated group model changed measured play in five of the six delayed split-and-reclaim cases. Replacing the child models alone preserved every measured public value across all 20 scenes. The child models still matter to exact simulation compatibility. They changed prop update entries and native state in 13 scenes and scheduled checks in ten.

## Gameplay

The [activity record](activity.tsv) separates orders, the first Moving or Reclaiming flag, empty inventory and cumulative credit. These are script ticks. All six delayed split cases issued ordinary reclaim orders on tick 120. Final credit means the last change in the cumulative reclaim statistic.

| Case | First public difference | Reference final credit | Group-only final credit | Difference in ticks |
| --- | ---: | ---: | ---: | ---: |
| D first heading | None | 138 | 138 | 0 |
| D second heading | 124 | 137 | 138 | +1 |
| O first heading | 143 | 212 | 147 | −65 |
| O second heading | 137 | 150 | 147 | −3 |
| D reserved | 243 | 251 | 247 | −4 |
| O reserved | 237 | 267 | 256 | −11 |

The combined substitution matched the group-only public series throughout. The largest shift occurred in the first oak case. The reference and child-only commander showed Moving from tick 145 during the work. The generated group case never showed Moving. The reference inventory emptied at 211 and the generated group inventory at 146. On the second oak heading neither commander showed Moving, yet final credit differed by three ticks. In both reserved cases the first movement, reclaim and credit ticks agreed at 121, 232 and 235. Differences came later.

Final resources matched across providers. The two ordinary intact groups paid approximately 7.5 mass and 50 energy for D, and 6.4 and 64 for O. The corresponding split objects paid 15 and 100 across five targets, and approximately 12.8 and 128 across eight. The standalone single subjects paid 1.5 and 10, and approximately 0.8 and 8. All delayed active orders cleared their intended inventories. Final stores alone obscure these transfers because the army was already at capacity.

## Why separate the controls

* The early D root had already split when the intended root order was due. No root order could be issued. The early single and split cases issued requests but showed no reclaim work or payment. In both the early split and its no-order control the inventory disappeared on tick 53. These results do not establish the cause of removal. They justify separating the delayed series from startup.
* The delayed quiet splits retained all five or eight objects. The same counts remained after the one preselected additional area event in each blast case. This bounds the result for the tested event only. The absent and passive cases isolate ordinary startup and the intact root.
* The early D split changed five prop updates on beat 20 and two states, yet no scheduled check changed. Conversely, the delayed D first-heading split changed the check at 100 while every sampled public value matched. For D second heading, a later inventory change at tick 124 and the first credit difference at 125 establish an additional gameplay effect. The [type differences](entries.tsv) and [lane comparisons](comparison.tsv) retain these distinctions.

## Coverage and decision

Twenty reference recordings supplied 6,620 live states and 148 scheduled checks. Each of the 100 clean readings had a matching observed replay. These comparisons covered 33,100 in-window view packets, 129,610 entries and 32,100 public observation ticks. All empty mounts matched the reference. Actual generated reads occurred in 16 group-only, 16 child-only and 19 combined trials. The remaining requested mounts were inactive for those inputs. Of the 51 active substitutions, 39 changed native state, 30 changed a scheduled check and ten changed measured public values. The ten represent five scenes, each reproduced with the group alone and the combined set. The deliberate selection of scenes precludes a frequency estimate for ordinary play.

Prioritize the generated group for reclaim timing and commander activity. Keep the child-only state discrepancy as a separate exactness issue. Require both kinds of comparisons on future candidates. The tests do not identify a model dimension, an internal mechanism, or the behavior of untested prop families. They provide no basis for a fixed time correction.

See [the measurement protocol](method.md) for scene definitions and limits. Run `node --test facts.test.mjs` from this directory. The 16 portable tests check the recorded evidence and include ten explicit rejection cases. They do not launch the engine or require access to the private recordings.
