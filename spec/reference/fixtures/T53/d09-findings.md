# T53 D09 Lacuna Basin results

The reference resolved UEB2304's `Turret_Muzzle_Left03` at
[slot 5](d09-model-queries.tsv). The six-path sim-25 override
[missed the same name](d09-targets.tsv).

The [warning](d09-logged.tsv) omitted the actor. The
[native observation](d09-requests.tsv) identified UEB2304 and
recorded the exact name as a string in argument 2 of
`CreateAttachedEmitter`. The [model read](d09-reads.tsv) matched
one T06 actor. Across [2,847,842 observations](d09-observed.tsv),
the observer counted one selector error, 1,155 ordinary misses and
no invalid results.

Each of the [four earlier emitter requests](d09-earlier.tsv) on
UEB2304 hit twice. This includes the C09 request for
`Turret_Muzzle_Right02` at slot 7. Both XAA0202 trail requests
hit three times each. The override readers read the UAA0204 model
once from sim-11. The observer saw no calls to its earlier trail
selector or to the earlier UEL0205 slider selector.

## Historical replay

The sim-11 [recording](d09-inputs.tsv) contains [13,808 command records](d09-commands.tsv).
All 271 reports matched the original server and reader. The game ended
at beat 13,535. The reader recorded two more states than the server.

The [six sim-25 overrides](d09-mounts.tsv) ended the game at beat
13,307. Against each original stream, [1,777 states differed](d09-intervals.tsv)
starting at 11,533. The override covered 226 fewer states than the
server and 228 fewer than the original reader. Of the 267 checks in
range, 36 differed at beats 11,550 through 13,300. The four reports
at 13,350, 13,400, 13,450 and 13,500 had no corresponding checks.
The lower mismatch count than in [C09](../T50/c09-playback.tsv)
does not show better agreement.

The [complete sim-25 reader](../T50/matches/history.tsv) of the
same recording ended at beat 13,347 with 238 mismatches. The
[fresh sim-25 match](../T50/matches/fresh.tsv) used a different
recording and passed with 267 reports. Neither the [complete reader](../T50/matches/history-warnings.tsv)
nor the [fresh match](../T50/matches/fresh-warnings.tsv) reported
a selector error.

The [ordinary and observed repeats](d09-playback.tsv) matched
the retained override on 5,334 registry entries, 13,310 states,
267 checks and the end beat. All three readers exited with status 1
without a crash. All [76 warnings](d09-warnings.tsv) matched in
[order](d09-order.tsv) and text after [redaction](d09-normalization.tsv)
of one preferences path and five opaque identifiers per run.
No reader reported a separate startup warning.

## T06 creation controls

The [four final1 runs](d09-controls.tsv) matched the
[T50 control counts and results](../T50/c09-controls.tsv).
Each observer tested [one name](d09-counts.tsv) at registration.
The native lookup, logged validity and model read agreed.
Both reference readers exited with status 0. Both override readers
exited with status 1 and one mismatch. All four had [both reports](d09-coverage.tsv)
and none reached game end.

Within each provider, the ordinary and observed readers agreed on
every state and check through beat 60. The providers
[first differed](d09-runs.tsv) at state 5 and check 50.
The measured slot alone cannot explain the simulation differences.

Run `node validate-d09.mjs` in the T53 fixture directory.
