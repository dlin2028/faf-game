# T50 C09 Lacuna Basin results

The reference resolved `Turret_Muzzle_Right02` on UEB2304 at
[slot 7](c09-model-queries.tsv). The retained sim-22 override missed it.

The [observer](c09-observed.tsv) identified **UEB2304** as the
[caller](c09-requests.tsv) of `CreateAttachedEmitter`. The
[warning](c09-logged.tsv) omitted the actor ID. The native operation
reported UEB2304, and its [model read](c09-reads.tsv) matched
one T06 actor. The call supplied `Turret_Muzzle_Right02` as a string
in argument 2. It was the only selector error.

Three [earlier requests](c09-earlier.tsv) on this model each ran
twice. `Turret_Muzzle_Left01` hit at slot 6, `Turret_Muzzle_Right01`
at slot 9 and `Turret_Muzzle_Left02` at slot 4. Neither earlier
XAA0202 trail request ran despite three reads of its model.
The UAA0204 and UEL0205 requests also had no attempts.

## Playback histories

The [six-path override](c09-mounts.tsv) produced a
`Turret_Muzzle_Right02` warning. The [full sim-22 reader](../T45/matches/history-warnings.tsv)
and [fresh sim-22 game](../T45/matches/fresh-warnings.tsv)
reported no selector failures. Those two histories do not establish
that this exact callback ran or succeeded.

The original [T35 sim-11 recording](../T35/a09.md) had 13,808
[command records](c09-commands.tsv), including 13,536 advances and
271 verification reports. All reports matched the original server
and reader. The game ended at beat 13,535. The original reader had
two extra states after game end.

The override ended at beat 13,515. Against both original streams,
[1,985 states differed](c09-intervals.tsv) starting at beat 11,533.
All 271 checks remained in range. Forty differed from beat 11,550
through 13,500. The override covered 18 fewer states than the server
and 20 fewer than the original reader.

The [retained override and both T16 readers](c09-playback.tsv) agreed
on 5,334 registry entries, 13,518 states, 271 checks and the terminal
result. All returned exit code 1 without crashing. All
[83 warnings](c09-warnings.tsv) matched in [order](c09-order.tsv).
For the text comparison we [redacted](c09-normalization.tsv) one
profile-specific preferences path and ten opaque identifiers in fixed
fields. We retained every warning. The reads came from the
[pinned profile](c09-inputs.tsv), including one UEB2304 read per
override reader.

On the [full provider](../T45/matches/history.tsv), historical
playback ended at beat 13,347 with 238 mismatches. The
[fresh game](../T45/matches/fresh.tsv) ended at the same beat and
passed with 267 reports. These runs used the same match settings
and different recordings.

## Isolated validity check

The [T06 final1 controls](c09-controls.tsv) kept the six overrides
for the negative arm. Each observer issued [one validity call](c09-counts.tsv)
at registration. The native results agreed with the logged validity
and model reads. Each observer matched its plain reader through
beat 60. The providers [first differed](c09-runs.tsv) at state 5
and check 50. Both [scheduled reports](c09-coverage.tsv) were present.

The reference readers returned exit code 0 with no mismatches. The
override readers returned exit code 1 with one mismatch. None of the
four short runs reached game end. These differences cannot establish
a cause for the gameplay drift. A new binding still needs a repeat
on this history and a separate fresh game.

Run `node validate-c09.mjs` in the T50 fixture directory.
