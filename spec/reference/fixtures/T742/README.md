# Two AI settings on sim-129

Both games passed on the [two installed readers](../T677/verification.tsv).
The [eight reads](readers.tsv) cover both original and Player recordings.
They matched 99,632 live states, 16 shutdown states, all 1,996 stored
reports and computed checks, and [16 timed army results](outcomes.tsv).
No desyncs occurred. These runs extend the [earlier 15-game panel](../T677/README.md)
without changing its coverage.

| Game | Settings | Last live beat | Army 2 defeat | Army 1 victory | Script faults per read |
| --- | --- | ---: | ---: | ---: | ---: |
| [norush](../T531/norush.json) | One minute, explored, unit cap 1,000 | 6,631 | 6,549 | 6,601 | 0 |
| [open](../T541/open.json) | Prebuilt units, no fog, unit cap 250 | 18,275 | 18,193 | 18,245 | 3 |

The two no-rush writers recorded 6,643 and 6,641 advances. Keep their
command offsets distinct. Against T531 default the first unequal live
state is at beat 485. In open, all three script faults recur on both
readers. No read used any of the [17 changed paths](../T677/paths.tsv).
The warnings column includes all diagnostic categories including faults.

Use the [grouped reader](../../../changes/2027-01-01-ai-settings.md)
with both unchanged tapes per setting in an unused directory on each
installation. Run again with `--review` on the resulting files. The
two reviews reproduced their receipts exactly. The command below uses
PowerShell variables for local paths to the private inputs.

```powershell
node tools/neroxis-recheck.mjs --grouped $kit $out $norushReference $norushPlayer $openReference $openPlayer
node tools/neroxis-recheck.mjs --grouped $kit $out $norushReference $norushPlayer $openReference $openPlayer --review
```

The first Player preflight reported a change to `bin` and stopped before
launch. Exclude that attempt. Both installations passed full rechecks
and the guarded playback and review runs. An additional file observer
saw only last-access notifications on Independent during preflight.
The earlier Player notification remains unattributed. No guard was
disabled. These are local replays using controlled installations.
