# T30 · F6 construction retest

F6 changed only the updates for beam ID 50000000 when compared directly with F5 at the same gait setting. It restored 353 beam entries, 331 states and nine scheduled checks. No previously matching row failed. This comparison includes the 14 original T30 cases and a second condition on each of the two movement cases. Those two recordings therefore contribute twice.

| Conditions | Comparisons | State mismatches F5 → F6 | Check mismatches F5 → F6 | Beam entries restored |
|---|---:|---:|---:|---:|
| Stationary, including idle | 12 | 1,024 → 985 | 15 → 14 | 39 |
| Movement, model only | 2 | 1,012 → 855 | 20 → 16 | 157 |
| Movement, generated F5 gait | 2 | 1,012 → 877 | 20 → 16 | 157 |
| All | 16 | 3,048 → 2,717 | 55 → 46 | 353 |

Only `shift` gained exact rows among the stationary cases. The first mismatch moved from 15 to 54 and check 50 matched. Front, low, power and idle stayed exact. Both movement orders changed despite the focus on stationary placement. With the generated gait, each order retained 626 changed partner entries, first at 177 on travel and 182 on auditfour. These entries explain why some restored beam updates do not restore the entire state. All four reserved cases retained every previous match.

The two versions agree exactly with each other on every event, whole-unit first sample, activity row and economy row. With the reference gait the two versions also match every non-beam reference entry. In 1,053 beam updates both versions still differ from the reference and also differ from each other. The results establish the effect on these synthetic recordings only.

## Reproduction and limits

Use the original T30 protocol, recordings, scenario variants and observers. F5 is T30 `response`. The walking conditions use T30 `responsewalk`'s gait with the indicated model. Each model alone uses the opaque reference gait where consumed. The original T30 passes were checked against their recorded identities. One missing F5 model-only comparison on travel was added alongside 16 F6 conditions. The 17 new conditions used 50 serial reader passes. The earlier T30 handoff remains unchanged. No new calibration or spatial observations were introduced.

* [Arms](f6-arms.tsv) identifies the generated model and gait by SHA-256. [Scenes](f6-scenes.tsv) identifies each T30 recording and its inclusive coverage. The hold series comprises the four previously reserved inputs.
* [Passes](f6-passes.tsv) records one condition per row. The read code gives model and walk in order. R means reference, G generated and a dash means no read. Each registry has 5,334 positions. Clean, army and ids are SHA-256 identifiers over the four T30 stream identities for state, checks, views and ordered entries, one per line with a final LF. The public ID pass was omitted on idle. Activity combines T30 economy and unit identities in that order. Events contain only the identity of the ordered T30 birth and disappearance rows. Sample is the identity of the existing observer's permitted world samples.
* [Deltas](f6-deltas.tsv) compares F5 and F6 separately against the original. Each row counts records by beat, with lane and ID for entries. A dash means no first difference. Prior and next give F5 and F6 mismatch counts. Fixed counts recovered records, gained counts newly failing records, both counts retained failures, and changed counts retained failures whose values differed between versions. The beam stream is family 5. Other contains every remaining ordered entry.

Run `node --test f6-facts.test.mjs` in this folder. The tests verify the supplied identities, agreement of observer passes, arithmetic, coverage and negative controls without reading private recordings.
