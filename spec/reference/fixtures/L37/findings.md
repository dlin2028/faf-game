# L37. The live logs agreed through game end in both directions

Two new [custom games](method.md) on Silence Ridge produced the same
logged bytes at both live desktops, both opposite desktop playbacks
and six logged readers per game. Native Sync put game end at 311 in
a016 and 315 in a017. The comparison covers printed fields through
those beats. Unlogged properties, earlier live games and service
play with an ordinary FAF peer remain unverified.

## Playback control and live runs

The a011 guest recording supplied a playback control only. The
logged desktop and reader agreed through file 315, four beats past
game end. The logged and ordinary readers agreed on states, update
counts, Sync, checks and registrations. The logged reader echoed nine
moderator events and omitted both later focus changes.

In each new game both clients used mode zero and the
[revised wait](../L36/findings.md#readiness-and-launch). Each engine
recorded the peer before the ready click. Both failed the separate
3841 probe before that click, the host before `GameFull` and the
guest after it. The actual game used 3840 and fixes `0x1F`.
The launch receipts request log retention. The files show coverage
without a separate desktop acknowledgment.

Each live connection reported army two defeated, army one victorious,
matching statistics and end before exit. Opposite playbacks echoed
recorded messages and received score data without direct results.
Each live log has ten warnings and a socket interruption after the
exit request. Playback desktops and readers each have seven warnings.
Each of these logs includes a traceback. All 18 reader observations,
including the control, reported zero mismatches.

## What the files cover

[Coverage](coverage.tsv) counts files, bytes and fields per stream
through end, starting at zero. Beat zero lacks a tick marker.
Tick markers continue through one beat past end. The move header
column gives the beat with command rows before its header.
Each motion row has a corresponding MoveTo row. Initial health counts
`AdjustHealth` rows. At the six positive scheduled beats the logs
contain both armies and the listed dirty entity counts.

The seven checks in each stream matched the [recorded values](../L39/reports.tsv)
and the reader calculations. The SHA-256 column covers their seven
16-byte values concatenated in beat order. Both new games delivered
all checks at their own beats. Off-schedule zeros supply no state
comparison.

The [suffix table](tails.tsv) compares each stream with the live host,
or the opposite desktop for the control. Writer identifies the
recording source. A dash means absent or inapplicable. Differences
include extra and missing files. The live pairs agreed through shutdown.
Across 22 streams, 6,904 files cover beats through end and 124 follow.
Each desktop ends with 94 deletion rows and a checksum without a
header. Each logged reader ends with an empty file. Three reverse
playbacks have termination rows before the header at 321.

## Reader focus changes the published state

Within either new game, readers with the same focus agreed on states,
update counts, Sync, checks and registrations, including two shutdown
rows where present. Logging preserved the ordinary focus -1 outputs.
[Changing focus](focus.tsv) changed every state digest beginning at
zero, including both shutdown rows. The table counts differing
rows through end and lists later update differences separately.
Later Sync frames all matched. Only focus 1 included
`StartCountdown`, at 156 or 157.

Controller statistics reported a last update at 311 in both games.
The readers emitted `StatsToSend` at [game end](../L34/reads.tsv).
Seven numbers out of 150 values differed in each comparison with
the controller. The cause remains unknown.

A separate recount rejected 16 altered inputs, including a changed
off-schedule motion value, missing beat, duplicate or reordered
report and a later file counted as live. The [public checks](evidence.test.mjs)
verify the screened tables. Raw logs and recordings remain private.
