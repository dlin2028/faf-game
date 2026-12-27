# T82 · K04 startup regression

K04 restored 536 of 1,016 previously different live entries. All
13,370 entries that already agreed still matched. Five trials retained
480 differences on `e 50000000`, each with a value different from
both the FAF 3840 reference and control 4. All whole-unit observations
matched.

## Results by starting heading

The [twelve recordings](../T24/keel/findings.md) were known regression
cases. Counts use the ordinary pass once per recording. The live
interval includes beats 0–60 or 0–260 on settle and settleturn.
Each recording has a check at zero and then every 50 beats.

| Heading | Trials | Restored entries | Still different | Failed checks |
| --- | --- | ---: | ---: | ---: |
| Empty | empty | 0 | 0 | 0 |
| 0° | plain, settle, shift, low, smallshift | 480 | 0 | 0 |
| 180° | back | 56 | 0 | 0 |
| 90° | turn, settleturn, east | 0 | 368 | 7 |
| −37° | slant | 0 | 56 | 1 |
| 27° | smallslant | 0 | 56 | 1 |

All 14,386 ordered entry keys kept their position. The [affected
ranges](start-ranges.tsv) cover every beat from 5 through the stop
on the eleven carrier trials. Each range either matched the reference
throughout or retained a third value throughout. No unit entry or other
key changed relative to the reference. The [comparisons](start-comparisons.tsv)
show 480 differing states and 480 differing views out of 1,132 each.
The [scheduled checks](start-checks.tsv) improved from 19 failures to
9 out of 32. The heading pattern describes these placements. It
does not identify the cause or predict untested headings.

## Whole units and identity

The [sample hashes](start-streams.tsv) match both controls on all
675 original observer rows. The two extended cases also repeated
the separate [identity observer](../T24/identity.tsv) with exact
decimal text. Across 27 ticks per case K04 returned 54 first-child
parent readings of `1342177282` (hex `50000002`) and 54 second-child
readings of `2` (hex `00000002`). All 108 matched the reference and
control 4. The [corrected sequences](start-identity.tsv) keep the
original observer's rounded first-child identifier out of the identity
comparison. The earlier [keel identity table](../T24/keel/keel-identity.tsv)
counts the first child across two generated models.

## Reader evidence

The [startup protocol](start.md) reused the original commands and field
pins. The assessor verified all 52 archived control passes before
26 new isolated offline passes. Each new pass used the same
[reader and registration order](start-inputs.tsv), its independent
field and the [K04 substitution](models.tsv) over the read-only reference.
Input hashes matched before and after. Traces confirmed the field
accesses and one carrier read on every populated pass. Empty had none.
Every observer matched its own ordinary live streams. All passed
the scripted marker three beats before the forced stop. Each had seven
warnings besides checksum reports and no script fault or crash.
Eleven K04 passes exited 1 with mismatches and fifteen exited 0.

The [78 receipts](start-readers.tsv) preserve every tail length.
Changes there compare shared post-stop rows with the same-mode
reference. The counts apply to states, views and ordered entries
individually. The five affected ordinary K04 readers had another
58 differing updates after the stop. Only five of twelve K04 ordinary
and observed pairs matched all five complete files. Ten K04 readers
matched the complete files of their corresponding reference.

SHA-256 for live rows follows T24 order with LF after each row, including
one LF for an empty sequence. The live receipt hashes four hex digests
in order, one per line for state, checks, views and entries. The file
receipt uses the same format with complete native file hashes and the
order file last. Range rows hash beat, reference, control 4 and K04
values separated by spaces. The [portable tests](start.test.mjs)
compare the tables with T24. The [attack trials](attack.md), combined
installation and lobby verification remain separate.
