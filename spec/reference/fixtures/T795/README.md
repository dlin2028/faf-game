# T795 · Complete Teams and Six recordings from the reference provider

The first attempts reproduced the omissions seen in [T537](../T537/README.md)
and [T539](../T539/README.md). Each second attempt stored the last
report. All four [reference writers](attempts.tsv) used the same input
bytes per case, with seed 4165, unchanged tools and normal closure.
All computations and live states agreed with their earlier games and
the [T634 Player repeats](../T634/README.md).

| Game | Attempt | Stored | Final required beat | Prior advances at last stored report | Total advances |
| --- | ---: | ---: | ---: | ---: | ---: |
| Teams | 1 | 176 of 177 | 8,800 | 8,766 at beat 8,750 | 8,808 |
| [Teams](teams.tsv) | 2 | 177 of 177 | 8,800 | 8,801 | 8,821 |
| Six | 1 | 225 of 226 | 11,250 | 11,215 at beat 11,200 | 11,256 |
| [Six](six.tsv) | 2 | 226 of 226 | 11,250 | 11,251 | 11,267 |

Retain the [two complete native identities](writers.json) and
[server exits](servers.tsv). Both first attempts remain excluded,
as do the four earlier files with missing reports. No report was
inferred, inserted or transferred. The repeats show that all the
reports can arrive under these conditions. They do not establish
the cause or frequency of a missing final report.

## Playback

The two [clean reference reads](reference-readers.json) reproduced
20,064 live states, four shutdown states, 403 checks, 5,334 registrations
per game and all [ten results in event order](reference-outcomes.tsv).
[The providers](access.tsv) matched for all 5,588 distinct payloads
in Teams and 5,717 in Six. [Five operation counts](operation-deltas.tsv)
increased on repeated requests. The normalized [diagnostic classes
and order](identities.tsv) matched. No [changed actions](changed.tsv)
were loaded.

Both [T744 installations](../T744/README.md) played both new files.
The [four installed comparisons](readers.tsv) matched 40,128 live
states, eight shutdown states, 806 scheduled reports, 806 computed
checks and [20 timed results](outcomes.tsv). Each reader encountered
one shared script fault in Teams and 31 in Six. No live state,
ordered Sync byte, lane, report digest, result or registry differed.
Compare the two Player recordings separately in [T756](../T756/README.md).
These repeats come from separate games on the same deterministic
input. They supply no public lobby or map acquisition evidence.

## Combined coverage

The 68 reads in T744, four in T756 and four here cover 19 distinct
AI inputs with one complete Player file and one complete reference
file each. Across 76 reads, 1,060,304 live states, 152 shutdown states,
21,236 stored reports, 21,244 computed checks and 596 timed results
matched. The extra eight computations are from two T744 shutdowns.
The 2,356 shared script faults remain open. Keep the fresh AI writers
in [T782](../T782/README.md) outside these totals.

## Repeat

Use [the reference procedure](../../../changes/2027-01-02-reference-ai-repeats.md)
for the two new inputs. Use a fresh directory for each installation
and review the closed outputs in reverse order. The unmodified files
are identified by size and digest. Preserve their own command offsets.

```powershell
node tools/neroxis-recheck.mjs --grouped $Kit $Output $TeamsReference $SixReference
node tools/neroxis-recheck.mjs --grouped $Kit $Output $SixReference $TeamsReference --review
node --test tests/neroxis-repeats.test.mjs
```
