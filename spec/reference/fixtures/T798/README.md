# T798 · Sim-132 playback of the complete repeat pairs

The installed reader matched all 26 [T710 recordings](../T710/README.md)
through their scripted stops. The [reports](reports.tsv) include
all 222 scheduled beats. The original [T706 files](../T706/recordings.tsv)
still have 15 omissions in 13 files. A dash in `old` marks each one.
`advance` and `remaining` count advances before and after the report
in the second recording.

| Field | Files | States and views each | Checks | Ordered entries | Markers |
| --- | ---: | ---: | ---: | ---: | ---: |
| Neroxis Syrtis | 6 | 1,886 | 40 | 86,850 | 13,905 |
| Local flat and beach | 20 | 8,140 | 182 | 94,104 | 64,000 |
| Total | 26 | 10,026 | 222 | 180,954 | 77,905 |

The [reader rows](readers.tsv) preserve the sim-131 strict verdicts.
Only the late rider and URS0201 probes match strictly. For the other
24 files the installed reader continued to emit views and entries
after the reference reader stopped. The earliest such difference
was tick 194 of the ordinary XSL0301 engineer preset, after its
tick 180 cap. [Stream rows](streams.tsv) distinguish that comparison
from `earlier`, the first difference between recordings after the cap.
Each trial counted one warning on the writer and each of the two
readers. Neither army resolved. Neither [changed action](loads.tsv)
was read. These trials measure short scenarios and recorded checks.

## Selection and reproduction

Follow the [selection rule](../../../changes/2027-01-02-installed-report-repeats.md).
Keep the original sim-132 case directory for each arm. Pair the
complete repeat directory and the corresponding sim-131 closed batch
by manifest, script and replay digests. Supply the case list and the
same two IDs in the [rerun plan](../../../../tools/differential/README.md).
Use separate fresh output directories for each comparison.

```powershell
node tools/differential/main.mjs rerun --plan $plan --bin $bin --grouped --logsync --kit $kit --pin $pin --out $out
node tools/differential/main.mjs delta --plan $delta --kit $kit --pin $pin --out $review
node tools/differential/repeat-reports.mjs $oldBatch $oldWork $newBatch $newWork $ordinary $probe
node --test tests/differential-repeat*.test.mjs
```

The initial installation watch reported activity before the first
job. Four later inventory checks agreed. The next run used the earlier,
incomplete URL0303 and URS0201 attempts for groups 172 and 174.
The comparison rejected the first mismatched manifest. Both groups
were excluded and rerun with the complete files. The updated runner
rejects that plan before launch. Both reconstructions from the eleven
retained groups and two corrected groups gave identical reports and
deltas.
