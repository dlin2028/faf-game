# T426 · Direct dive orders

Use the [two generated plans](../../../changes/2026-12-29-dive.md).
Each of the 14 registered units with a dive command completed both
transitions and displaced horizontally on the changed layer.
The paired ordinary and probe runs agree through beat 300.
They cover 4,214 states per arm, 98 checks and 36,275 ordered entries.
The motion tables identify callbacks and first completed frames
separately. XSB3202 was created directly. Its automatic dive
after construction remains untested.

[Installed sim-97](sim-97.tsv) matches all 28 live streams,
including all 8,428 states and 196 scheduled checks. All recorded
reports are present. None matches the full tails, with differences on
199 view rows and 1,368 entries in total.

## UES0401

The ordinary live behavior agrees. The probe accounts for the only
unequal ordered stream. Of the 73,206 point observations across
all actors, 1,785 differ on this actor. Its first difference is
slot 1 forward X at script tick 6. The point XYZ agrees then.
The first dive command arrives later, at tick 8.

[Intervals](ues0401-differences.tsv) are inclusive script ticks.
Count a row once when any of XYZ or forward XYZ differs. Multiple
fields can differ in a single row. The last two columns give six
binary32 words at each slot's first difference. The measured
slots are 1–4, 9, 10 and 44. Control 44 descends from 10.
The [read list](rest/action-reads.tsv) shows three opening actions.
Loading a file alone cannot establish the contributing track.

The pilot and rest directories contain the screened handoffs.
Use each `receipts.tsv` to check the measurement files,
`native.tsv` for the individual script and recording identities,
and `through-cap.tsv` for the boundary. The pose tables retain the
reviewed observations. Missing clocks remain unmeasured.
