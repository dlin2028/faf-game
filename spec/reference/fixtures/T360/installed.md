# T360 · Six fresh AI games with naval and air combat

Use the [recorded setup](method.md), [reference checks](verification.md)
and [T358 reader procedure](../T358/installed.md). Work from a verified
installation, a separate profile per game, the one private field mount,
nine packages in order and the generated provider. Recheck each recording
and reader after the run. Keep the same field ID from T289 distinct by
recording digest, player setup, seed and settings.

All six [reference runs](results.md) end naturally. Every stored report
is covered on that side. Both installed generations match S44 and
diverge on five other recordings, including the first state and check
shown below. Their state, check and synchronization files agree with one
another on each recording.

| Case | First state | First check | Native desyncs | Expected end | Actual end | Exact timed results |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| S44 | — | — | 0 | 15,515 | 15,515 | 4 of 4 |
| S43 | 19,723 | 19,750 | 82 | 24,643 | 23,819 | 1 of 3 |
| S53 | 6,216 | 6,250 | 136 | 24,279 | 13,159 | 0 of 4 |
| S33 | 9,565 | 9,600 | 196 | 20,179 | 19,367 | 0 of 6 |
| S10 | 12,755 | 12,800 | 36 | 14,743 | 14,599 | 1 of 5 |
| S08 | 17,787 | 17,800 | 85 | 22,163 | 22,047 | 0 of 8 |

For both [sim-91](sim-91.tsv) and [sim-92](sim-92.tsv), 83,110 of
121,528 live state rows match, 25,412 differ and 13,006 are absent.
Of 2,433 stored reports, 1,638 match, 536 differ and 259 lack computed
counterparts. In S10 the report for 14,600 differs when the reader
reaches 14,601 but has no corresponding native desync. The engine
reports 535 desyncs. Compare each army's 12
terminal counters in [sim-91](sim-91-armies.tsv) and [sim-92](sim-92-armies.tsv).
Check end beats and ordered results independently of counters.

An exposure file lists additional reads for its recording relative to
T289 and T358. Reading a file does not prove which entity or phase used
it. A file loaded only after divergence cannot account for the first
failure. Retain this baseline for one-change tests and confirm later
editions on the intact ordinary recordings.
