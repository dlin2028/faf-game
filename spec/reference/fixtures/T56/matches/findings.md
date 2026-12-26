# Lacuna Basin after the final two emitter lookups

## Interchange across editions

The two whole installations, [sim-27](../../T53/matches/builds.tsv) and [sim-28](builds.tsv), used on the old recording each reproduced the other's 13,350 states and 267 checks. Those are comparisons of sim-27 and sim-28 on the same sim-11 recording. **Neither whole installation reproduced sim-11.** Both reported 238 mismatches and ended at 13,347 instead of 13,535. The [changed model](mounts.tsv) had no data read on this route.

The isolated [six-file replacements](reads.tsv) did exercise the changed model. The E09 experiment removed the remaining [selector warning](history-warnings.tsv) in this test. Both the [D09 replacement](../../T53/matches/history.md) and E09 replacement had 40 mismatches against the old recording, 13,539 states and no end marker. The totals conceal a change in behavior. Compared [directly](readers.tsv), the two replacement readers differ on 1,996 states starting at 11,543 and on 40 checks starting at 11,550. The server reference first differs from each at 11,533.

## Separate fresh matches

The [sim-26 observations](../../T53/matches/baseline.tsv), [sim-27](../../T53/matches/fresh.tsv) and [sim-28](fresh.tsv) all produced 2,546 builds. Team 2 won at the same end beat of 13,347. The two new launches reproduced every one of the prior installation's 13,348 live states and 267 sampled checks. All eight [army results](armies.tsv) agree with the respective server. Both new runs produced 13,350 sync frames with identical [file digests](outcome.tsv). Each reader reproduced its own server exactly. The recording bytes differ. Four sim-27 reports and two sim-28 reports arrived at their scheduled beat. Maximum delays were 21 and 19 beats. Both covered all 267 scheduled values.

These observations are specific to the stated field, input, tools and scenario settings. They provide evidence of stable outcomes across two corrections on this route. They also show why equal error totals, equal winners and equal recording bytes are separate questions.
