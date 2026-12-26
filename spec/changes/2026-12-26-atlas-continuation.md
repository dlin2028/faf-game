# Exhaust and effects after the shoals update

## Input and scope

Use the new successful control lookups in [T42](../reference/fixtures/T42/README.md). A11 refers to the Albatross Cut match with the new generated projectile models added in sim-15. B11 refers to the same field with a sim-11 recording and ten later files from sim-18. C11 is the complete new sim-18 match on Albatross Cut. Compare each model with its own earlier selector list. A different unit using a string is insufficient evidence for a new binding.

Read the cases in order, lowercasing each case to obtain its filename prefix. Use the model queries, targets, runtime requests and the corresponding role-specific reads. Resolve a path through T06. Join each error to a positive target on the same actor, full model, text and control. For previously measured selectors accept the positive result only when the entire tuple agrees. Keep all raw counts separate from the unique names. Require the same slot and path in the local target file and controlled query. An ordinary miss, count of calls or generated position cannot establish another positive result.

The table specifies our own relative positions, in x, y and z fractions of the T05 extent. Use [the rounding and parent convention](2026-12-26-atlas-bindings.md). The slots and API spellings are the only new model inputs. Keep the same extents, counts, faces, weights, aiming axes, turret behavior, projectile origins and rest transforms for preexisting names. Do not add a second carriage to a barrel, move a neighboring effect or turn a trail into a weapon. Register the numerical slot even when it shares the same origin with another control.

| Control | Actor | Name | Slot | Parent | Position |
| --- | --- | --- | ---: | ---: | --- |
| [A11](../reference/fixtures/T42/a11.md) | URA0203 | Exhaust_Left | 5 | 0 | −0.31, 0.005, −0.41 |
| [B11](../reference/fixtures/T42/b11-findings.md) | DRA0202 | B04 | 2 | 0 | 0, 0, −0.41 |
| B11 | DRL0204 | Turret_Muzzle_03 | 20 | 13 | 0, 0.808, 0.457 |
| [C11](../reference/fixtures/T42/c11.md) | UEA0304 | Contrail_Left | 8 | 0 | −0.48, 0, −0.28 |
| C11 | XSA0204 | Contrail_L | 1 | 0 | −0.48, 0, −0.28 |

The two named trails of the small aircraft DRA0202 share the authored center exhaust. DRL0204's third effect rides the same moving tip as its first two. URA0203 places its exhaust at the left engine position with no new link between the wing and either projectile.

The two C11 aircraft each use the outer end of the left wing. The exhausts on the same aircraft stay where they are. The differing spellings do not make either label valid on the other aircraft. Of the 18 observed C11 errors, nine involved UEA0304, one XSA0204 and eight involved earlier positive measurements. For these eight use A11, B11 and [the A06 follow-up](../reference/fixtures/T41/a06.md) on the exact paths. No new names for these earlier pairs are necessary.

## Acceptance

* For A11 confirm the sim-15 recipe, fresh recording, required reads from sim-15 and three agreeing playbacks. For B11 confirm the sim-11 input, sim-18 donor, ten-file count, earlier model reads and three reads of the affected layer. For C11 require the sim-18 build, its distinct [fresh match](../reference/fixtures/T35/shoals/fresh.tsv), positive reads from that build and agreement of both additional readers with the first. Keep the earlier coverage gaps and late checksum differences in the portable records. An ID or bare file existence check cannot establish the positive read.
* For each new slot, compare reference and candidate with both observed and ordinary readers. Every reader must have the full 5,334 registry entries, 61 states, two computed checks and a positive model read for the tested target. Where aggregate and per-target tables differ in structure, match the same four provider and observation combinations per target. Require an observed hit at the reference and an observed miss at the candidate. Neither ordinary reader reports observed validity. The final3 recording contains only a single recorded report. Record this separately from the computed checks. The final1 and final4 recordings used here each contain two reports. The C11 sim-18 controls differ from the reference at beat 50 on both. Do not require agreement between different providers as a condition for recording a slot.
* Reject unsupported positives, any increase in the number of resources in [the inventory](../inventory/README.md), wrong counts, absent actors, mismatched providers, shifted slots, missing baselines and an accidental barrel or new projectile. Verify complete positive and negative lookup coverage after generation. Check the generated model independently and require a full build diff against sim-19. Reopen unmodified historical recordings and separately run new games. Report all disagreements and any newly exposed failures.
