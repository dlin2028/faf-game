# Six failed requests on March of Terns

The new sim-29 A30 [trial](a30-trial.tsv) produced six failed requests on three models. The [native calls](a30-requests.tsv) identified each actor. Each selector was a string in argument 2 under the extended rule. The [isolated controls](a30-lookups.tsv) returned a reference hit and a sim-29 miss for every pair.

| Actor | Requested selector | Failed caller | Errors | T06 test | Reference slot |
| --- | --- | --- | ---: | --- | ---: |
| URL0309 | `Buildpoint_Right` | `cfunc_AttachBeamEntityToEntityL` | 2 | final3 | 3 |
| URA0104 | `Char01` | `cfunc_CreateLightParticleL` | 1 | final3 | 6 |
| UEA0305 | `Turret_Down_02` | `cfunc_CreateAttachedEmitterL` | 3 | final1 | 4 |

The reference slots are zero-based. No exact model and selector pair had a prior measurement in the [35 tables checked through T57](a30-checks.json). All three [new measurements](a30-model-queries.tsv) fall within the [existing bounds](a30-actors.tsv). A previous result on another actor cannot establish the slot.

## New recording

The game ended at beat 23,855. The strict verdict and the separate [outcome receipt](a30-receipt.tsv) passed. The original reader matched all [eight army results](a30-outcomes.tsv), 23,856 live states, and 478 calculated checks. The [recording](a30-commands.tsv) carried every [scheduled report](a30-reports.tsv), ten on the scheduled beat.

The [plain and observed repeats](a30-playback.tsv) agreed with the original reader on all 23,858 states, including both shutdown states, all 478 checks, the order of 5,334 registrations, and the end marker. The [stream hashes](a30-streams.tsv) cover each indicated group of rows with one LF per row. All four native processes exited with status 0.

Both repeats matched the reader's [110 warning categories in order](a30-order.tsv). Each also emitted one [profile startup warning](a30-warnings.tsv). All four logs included one other fault. The [selector warning sequence](a30-history-events.tsv) agrees with the [six errors in order](a30-error-order.tsv). The group number counts rows of the requests table starting at one. The first two warnings supplied neither actor nor caller. The third supplied the caller alone. A dash marks a missing or inapplicable observation.

The [observer](a30-observed.tsv) counted 4,994,091 operations, including [1,187 ordinary misses](a30-statuses.tsv), six errors, and no invalid results. All errors had a unique T06 actor and [positive model reads](a30-reads.tsv). Every reader read URL0309 twice and each other affected model once.

After normalization, the [access traces](a30-access.tsv) differed on [three counts](a30-access-differences.tsv). Each repeat performed a second metadata check on a generated prop. The plain repeat also checked a meshes package entry twice. No read count changed.

## Historical comparison

The [T57 sim-26 trial](../T57/a30.md) recorded 634 errors on ten model and selector pairs. None of those selectors failed in either historical attempt or the new game. [Two models went unread](a30-history-models.tsv) in all three attempts. The missing warnings establish no successful call on XSA0302 or XSA0304.

Both [historical attempts](a30-history.tsv) used the sim-26 recording. The overlay changed ten files on sim-26. The other attempt used the full sim-29 installation. Their states and checks matched each other. Each differed from the original sim-26 reader on [5,977 states and 120 checks](a30-history-differences.tsv), starting at beats 17,881 and 17,900 respectively. Each lacked the final 428 reader states and eight checks. Both ended at 23,855 with 120 mismatches and exit status 1.

Both historical attempts logged the [same six selectors, supplied callers, and supplied actors in order](a30-history-events.tsv) as the new A30 reader. The warning ordinals count all warnings separately in each log. The three native attributions above apply only to the new recording.

## Isolated checks

Each observed arm tested only the requested selector, once at actor registration. Logged validity agreed with the native result. Each [plain and observed arm](a30-controls.tsv) read [each tested model](a30-control-reads.tsv) once. The final3 reference observer performed one additional [metadata check](a30-control-details.tsv) on a meshes entry. Both reference readers matched T06 in each scene.

Within each provider, both readers matched through [61 states and two checks](a30-samples.tsv). Across providers, [both scenes differed](a30-runs.tsv) at every state from beat 5 through beat 60 and at check 50. Both sim-29 final1 readers reported one mismatch and exited with status 1. The [final3 recording omitted the beat 50 report](a30-coverage.tsv). Both sim-29 final3 readers reported zero mismatches and exited with status 0. No short control reached a natural game end. These comparisons establish lookup validity only. They do not identify the cause of the simulation differences.

## Verification

Run `node validate.mjs` and `node --test validate.test.mjs` in this directory. Run `node validate.mjs ..` from the installed fixture to check the catalog, editions, T06 actors, bounds, earlier measurements, and any shared [T59](../T59/README.md) results. The portable tests use screened evidence. A native repeat needs the private recordings and pinned tools. Any generated model change requires separate design review.
