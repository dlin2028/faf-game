# T42 B11 historical overlay results

The [native observer](b11-observed.tsv) recorded one failed
`CreateTrail` call on DRA0202 and one failed `CreateAttachedEmitter`
call on DRL0204. The [emitter warning](b11-logged.tsv) gave no unit
ID. The [observer](b11-requests.tsv) identified both callers by
reported ID and loaded model. Each had one matching T06 actor.

| Unit | Requested selector | Overlay | [Reference result](b11-model-queries.tsv) |
| --- | --- | --- | --- |
| DRA0202 | `B04` | Miss | Slot 2 |
| DRL0204 | `Turret_Muzzle_03` | Miss | Slot 20 |

## Earlier requests

The [original T35 game](../T35/a11.md) had five errors across four
selectors. The [overlay trace](b11-prior.tsv) recorded one `B02`
hit on DRA0202 at slot 4, two `Turret_Muzzle_02` hits on DRL0204 at
slot 21 and two `B01` hits on XSA0203 at slot 1. The UAA0204 model
[loaded](b11-reads.tsv) but the earlier `Contrail_R` request did
not run. Its callback remains unverified in this playback.

## Playback and coverage

The [historical overlay](b11-inputs.tsv) mounted ten files for the
T35 A11 and A14 groups from sim-18 above sim-11. The original
eight-player game ended at beat 16,559. The server and reader agreed
on all 16,560 shared states and 332 scheduled reports.

The [retained overlay reader, T16 observer and ordinary reader](b11-playback.tsv)
agreed on 5,334 registry entries, 16,318 states, 327 checks, warning
categories and the verdict. All three ended at beat 16,315 and
returned exit code 1 without crashing. Against both original streams,
[1,366 states differed](b11-intervals.tsv) starting at beat 14,952.
Of 327 checks compared, 27 differed starting at beat 15,000. The
reports from beat 16,350 through 16,550 fell outside the run. The
overlay covered 242 fewer states than the original server and 244
fewer than its reader.

The overlay also logged 161 missing mesh warnings against the
original reader's 160. The trace cannot establish a cause for the
gameplay differences or assign individual requests to beats.

## Isolated controls

The [T06 final3 controls](b11-controls.tsv) kept all ten overlay mounts
in the negative arm. Each observer tested one name on each identified
actor. The logged results agreed with the native lookups and
[positive model reads](b11-validity.tsv). On each provider, both
readers agreed through beat 60. All four short runs exited with
code 0 and did not reach game end.

Only beat 0 had a [recorded report](b11-coverage.tsv). The providers
[first differed](b11-runs.tsv) at state 1 and computed check 50, so the
zero mismatch counts cover only the recorded beat. Retest the actual
callbacks after adding the bindings and run a fresh match.

Run `node validate-b11.mjs` in the T42 fixture directory.
