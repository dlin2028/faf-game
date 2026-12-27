# L41. Both minimized games closed after the score arrived

The game and launcher exited zero on both builds after a requested
close. Neither guard forced an exit. This supports the [prediction](method.md)
for the two windows tested. The [L40 failures](../L40/findings.md)
stand. Both earlier live runs needed forced stops, and the first
packaged replay was interrupted. The earlier records do not establish
which windows received those requests.

## The two live closes

The [window observations](windows.tsv) and [desktop receipts](desktops.tsv)
give elapsed milliseconds. Each first check found an unminimized window.
The guard recorded a minimize request and eleven consecutive minimized
samples per run. Each series spanned 1,094 ms. The window, owner and
launcher parent stayed the same through the final check and request.
The diagnostic start identified the same child as the window samples.

| Build | Score to first check | Score to close request | Request to guard finish | Score line | Minimized line | Session end line |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| sim-32 | 90,934 | 92,485 | 485 | 3268 | 3310 | 3311 |
| sim-34 | 90,846 | 92,440 | 728 | 3256 | 3298 | 3299 |

These intervals use the window guard's score observation. The separate
result timestamp rounds to one millisecond earlier in each run.
Each log has eight game clock samples at 3:58 between score and
minimize. The final pace sample showed no simulation ticks.
Both close requests were accepted. No timer quit appeared.
The guard finish times bound the combined shutdown interval.
The records do not time each exit separately.

## Results and recordings

The [writers](writers.tsv) used the same setup and 18,000-tick cap as L40.
Each reported defeat for army 1 at 2301 and victory for army 2 at
2353. Each 22,890-byte recording matched the other build and its own
L40 recording, including header and command hashes. The same
[command positions](../L40/commands.tsv) and
[48 reports](../L40/reports.tsv) cover both. Neither writer added
advances or reports. Both ended with Advance 2,387 and no EndGame
command.

The four [reader receipts](readers.tsv) match the corresponding L40
rows. O denotes the writing build and X the opposite build. All four
reproduced both live outcomes, counts of 10 and 154 built, and a
single Sync end at 2383. All 2,386 states, including two later rows,
and all 48 computed checks matched across builds. The same
[18 statistical differences](../L40/differences.tsv) remain in each
live comparison. Decoder application of the reports and independent
live state histories remain unknown.

The [reader data operations](providers.tsv) matched L40 after ordering
by operation and relative name. The original order differed.
All four had 9,346 metadata queries. W34O had one more than its L40
counterpart. The desktop logs identify mounts, without a full physical
read trace.

## Opposite desktop playback

P32 played W34 and P34 played W32. The input paths, original build
receipts and qualification records distinguish the two writers even
though the recordings have the same hash. Neither replay created
a second recording or a new writer receipt.

Each desktop received all six echoes and logged score data immediately
before quitting at tick 2383. P32 logged the score and quit on lines
805 and 806. P34 logged them on 791 and 792. These positions match
L40's P32b and P34 respectively. The interrupted P32a had neither
event. The games, launchers and [verified helpers](helpers.tsv) all
exited zero. Both guards reported helper cleanup and zero restoration
status. Neither replay desktop sent direct results. The echoes and
score do not establish an independent simulation end.

## Evidence limits

The independent check reopened both L40 recordings and compared
their timelines separately with L41. It detected 48 changes per
writer and seven per packaged replay, including changes to ownership,
window timing, exit flags, end evidence, input selection and helper
identity. A separate comparison matched the original scores.

The [public tests](evidence.test.mjs) use screened tables and earlier
L40 receipts. Log lines start at one. Dots separate successive
line numbers or sample times. A dash marks an absent event. In the
window table each Y denotes a minimized sample. The observations
cover one machine. Neither sampled endpoints nor receipt hashes
prove isolation. This test did not exercise a menu click or the FAF
service.
