# T56 E09 Lacuna Basin results

The reference resolved UEB2304's `Turret_Muzzle_Right03` at
[slot 8](e09-model-queries.tsv). The six-path sim-27 override
[missed the same name](e09-targets.tsv). The historical replay
still had 40 mismatches and no game end.

The [warning](e09-logged.tsv) omitted the actor. The [observer](e09-requests.tsv)
identified UEB2304 and recorded the name as a string in argument 2
of `CreateAttachedEmitter`. The [model read](e09-reads.tsv)
matched a single T06 actor. Across [2,930,587 native observations](e09-observed.tsv),
the observer counted one selector error, 1,152 ordinary misses
and no invalid results.

Each of the [five earlier UEB2304 requests](e09-earlier.tsv) hit
twice. These included both D09 calls to `Turret_Muzzle_Left03`
at slot 5. The two XAA0202 trail selectors each hit three times.
The observer recorded no attempts for the earlier UAA0204 trail
or UEL0205 slider.

## Historical replay

The [sim-11 recording](e09-inputs.tsv) contains [13,808 command records](e09-commands.tsv).
It ends with an advance and contains no end-game command. The original
server and reader agreed on every live state and all 271 checks.
The original reader reported game end at beat 13,535 and produced two
additional states.

The retained [six-path sim-27 override](e09-mounts.tsv) reported no
game end. Its [state differences](e09-intervals.tsv) start at beat
11,533. Against the server, 2,003 states differed and the override
produced three additional states. Against the reader, 2,005 states
differed and the override produced one additional state.

All 271 recorded reports had a corresponding check. The 40 checks
at beats 11,550 through 13,500 disagreed with the recording.
[D09](../T53/d09-playback.tsv) covered 267 reports and disagreed
on 36. Its four uncovered reports fall within the 40 mismatches
in E09.

The separate [complete sim-27 reader](../T53/matches/history.tsv)
reported game end at 13,347 with 238 mismatches. Its
[334 warnings](../T53/matches/history-warnings.tsv) included no
selector error. That reader [never read](../T53/matches/reads.tsv)
the model changed in D09.

The [ordinary and observed repeats](e09-playback.tsv) matched
the retained override on all 5,334 registry entries, 13,539 states,
271 checks and the absence of a game end. All three readers
exited with status 1 without a crash. All [89 warnings](e09-warnings.tsv)
matched in [order](e09-order.tsv) and text after [redaction](e09-normalization.tsv)
of one preferences path and six opaque identifiers per run.
No reader reported a separate startup warning.

## T06 creation controls

Both [observed final1 runs](e09-controls.tsv) tested
[one name](e09-counts.tsv) at registration. Each native lookup
agreed with the logged validity and the model read. Both reference
readers exited with status 0. Both override readers exited with
status 1 and one mismatch. All four readers had
[both reports](e09-coverage.tsv). None reached game end.
These results match the [D09 control counts](../T53/d09-controls.tsv).

Within each provider, the ordinary and observed readers agreed on
every state and check through beat 60. The providers
[first differed](e09-runs.tsv) at state 5 and check 50.
The slot measurement does not establish the cause of that difference
or the historical replay mismatch.

Run `node validate-e09.mjs` in the T56 fixture directory.
