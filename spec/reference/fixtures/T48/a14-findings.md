# T48 A14 fresh Whelk Shoals results

The [sim-20 trial](a14-trial.tsv) **failed** because the recording
lacked the final verification report at beat 14,850. The game ended
at beat 14,851. All 297 recorded reports through beat 14,800 matched.
Eight arrived on their scheduled beat.

The server and original reader agreed on 14,852 shared states and
all 298 computed checks. The reader had two additional states.
The successful native exit covers the reports present in the file.
It cannot establish that the recording was complete.

The [three readers](a14-playback.tsv) agreed on 5,334 registry entries,
14,854 states, 298 calculated checks, [warning categories](a14-warnings.tsv)
and the terminal verdict. All exited with code 0. The
[last check](a14-reports.tsv) matched on all four native streams
even though the recording lacked that report. Each stream logged one
AI fault.

## Actor and prior control

The [observer](a14-observed.tsv) recorded one
[`CreateSlider` error](a14-requests.tsv) on UEL0205 for
`Turret_Recoil_Right`. No actor ID accompanied the error. The native
model name matched one T06 actor and the [loaded model](a14-reads.tsv).

The [T45 A09 controls](../T45/a09-controls.tsv) missed this exact
pair on sim-19 and resolved it on the reference at
[slot 4](../T45/a09-model-queries.tsv). The sim-20
[model digest](a14-inputs.tsv) matches the
[sim-19 donor](../T45/b02-mounts.tsv). No new isolated query was
needed. The actual sim-20 slider request still failed.

## Previous requests

Eight of the ten [earlier Whelk Shoals pairs](a14-earlier.tsv)
produced hits, including one UEL0205 `Turret_Recoil_Left` at slot 3
and four `Turret_Muzzle_Right` hits at slot 9. The URL0202 and
URA0203 models were absent. Neither of their earlier callbacks ran.
The table keeps the earlier error counts separate from this game's
hits, errors and untested pairs.

Run `node validate-a14.mjs` in the T48 fixture directory.
