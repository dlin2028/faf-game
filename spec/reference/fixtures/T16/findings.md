# T16 results on sim-4

The seven recordings produced 2,453 named lookup errors on sim-4. The reference resolved all 30 operations across 29 distinct model and selector pairs on 25 models. Attached emitters accounted for 1,529 errors, trails for 844, and sliders for 80. The reference produced no named lookup error.

| Unit | Consumer | Selector | Reference index | Sim-4 errors |
| --- | --- | --- | ---: | ---: |
| `ual0001` | Slider | `Right_Turret_Barrel` | 17 | 3 |
| `xsl0103` | Slider | `Turret_Barrel` | 2 | 77 |
| `ura0103` | Attached emitter | `Muzzle_L03` | 8 | 7 |
| `xsa0103` | Attached emitter | `Center_Projectile` | 2 | 4 |

The [requests](requests.tsv) table preserves each failed operation, its arguments and counts per recording. A dash under `reported` means the observer supplied no blueprint ID. This happened on the two slider operations. Each loaded model identifies exactly one T06 unit. The other operations reported the same unit as T06. Each comparison uses the exact model, API, argument, rule, type and selector. Across the 86 combinations of recording and failed operation, 21 had a reference hit only in a different recording. Those account for 91 errors. No call pairing assumes that the simulations remained synchronized.

## Validity and passenger tests

Sim-4 reported 3,953 ordinary validity misses on 62 distinct names paired with models. All matched negative results in the reference recordings or earlier fixtures. Keep those names absent.

The passenger routine `GetBestAttachPoint` also missed `AttachPoint` on 17 models in 169 calls. Reference recordings established hits for 11 of these models. The other six models had no corresponding late reference query. Their [control probes](targets.tsv) found four hits and two misses. In total, 161 sim-4 passenger calls requested names that the reference resolved. The remaining eight used `uea0102` or `url0101`. Preserve both misses. Keep the late reference misses on `uea0001` and `url0106` as well.

For each [control unit](counts.tsv), test only `unit:IsValidBone('AttachPoint')` in its T06 scenario. The [control runs](runs.tsv) matched 61 live states and two checks under each provider. The [six query rows](control-queries.tsv) identify these tests by `final1`, `final3`, or `final4`. In `requests.tsv` a control has zero late reference calls. The probe establishes model lookup only.

## Coverage and limits

[Grouped queries](model-queries.tsv) contain 1,359 late reference operations on 147 models and the six control probes. Compared with T01, T02, T03, T04, T06, T07, T14, and T15, the late runs added 107 positive bindings and one miss. The controls added four hits and two misses. Of the 108 new late bindings, 48 had no corresponding sim-4 lookup. Fourteen previously unrecorded names succeeded only on sim-4 across four models supplied by `units.nx2`. They are outside this reference table. No reference slot required an inferred assignment.

[Recording totals](recordings.tsv) cover all 9,335,572 observer rows. The table separates callbacks and calls without a model. Every named hit, miss and error used one uniquely loaded model. The grouped queries exclude callbacks, numeric arguments, counts and reverse queries. The warning columns count all log lines beginning with `warning:` independently of lookup errors. One error need not produce one warning.

The observer and plain reader agreed on the 5,334 registry entries, all states, all scheduled checks, stream lengths, and warning counts in each of the 14 comparisons. Provider differences appeared at beat 62 in cases 001 and 005, beat 2 in 002, and beat 1 in the remaining cases. These are the first published state differences. The first differing checks were at beat 100 for 001 and 005, and beat 50 otherwise. Counts span each complete diagnostic run, including any reader tails. For example, case 007 produced 14,814 states on sim-4 and 11,262 on the reference. Compare providers only through their overlap. A query row has no beat and cannot establish the cause of a state difference.

Run `node validate.mjs` here to check the fixture tables. Use the [procedure](README.md) for a native replay comparison.
