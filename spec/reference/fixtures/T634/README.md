# T634 · Late checks in native Neroxis recordings

The sim-124 Teams and Six repeats store all 403 scheduled reports.
The earlier [Teams](../T537/README.md) and [Six](../T539/README.md)
recordings still lack their final reports on both writers. Keep
the four omissions when qualifying those files.

| Game | End beat | Last check | Advances in earlier Player file | Advances in repeat | Advances before last report | Advances after it |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Teams](teams.tsv) | 8,807 | 8,800 | 8,808 | 8,820 | 8,800 | 20 |
| [Six](six.tsv) | 11,255 | 11,250 | 11,256 | 11,267 | 11,252 | 15 |

## Repeat the measurement

Use the [seven-field Player](../../../changes/2027-01-01-seven-fields-124.md)
and fresh output directories. Keep the reference games and both new
recordings private and unchanged.

```powershell
node tools/neroxis-rosters.mjs $kit $teams teams
node tools/neroxis-rosters.mjs $kit $six six
node --test tests/neroxis-timing.test.mjs
```

Both repeats use seed 4165. Require the same match digest and header
as the earlier Player. Check the actual server and reader digests,
terrain, participant order, stored authority, all outcomes and build
counts against [the run identities](writers.json). Read each native
recording with `readRecording(bytes,'local')`. Verify the report
sequence including the opening check and compare the digest for
beat B with the writer's computed row at B. Preserve each report's
byte offset and advance count. The number of advances before a report
can vary with scheduling. Neither the replay SHA nor that count is
a deterministic target for a future write.

The two writer state and check files match the earlier Player files
byte for byte. The reader state, checks, Sync and lanes match each
earlier Player-on-Player result byte for byte. The 20,064 live states,
403 computed checks and all ten timed army outcomes agree. Two further
reader states per game are outside the live comparison. Each game
keeps one shared script fault. Among reports present on the earlier
Player, 31 in Teams and 26 in Six occupy the same offsets in the repeat.

## Interpreting the end of the recording

The [timing check](../../../../tools/neroxis-timing.mjs) applies to
the pinned local AI server, one source, ordinary 150 ms pacing, speed
+10 and no external commands. It uses a report interval of 50 beats
and a unit-advance recording. The opening report precedes the first
advance. For a later check B, the client has already recorded advance
B before that check is available to the command queue. The last
dequeue before enqueue is no later than B−1. The server can issue
99 advances beyond that dequeue. The next dispatch can record the
report after B to B+98 prior advances and before a following advance.
A file ending at N advances gives an additional upper bound of N−1.

The [38 earlier writer receipts](../../../../tests/neroxis-timing.test.mjs)
contain 10,614 stored reports. All satisfy these bounds. The largest
observed lag was 93. The original recordings do not contain the
number of outstanding requests at closing time. The repeats establish
that the last report can arrive. They cannot identify its actual
queue position in the earlier games or repair a missing report.
The ordinary reader still rejects incomplete reports. None of these
diagnostic runs checks the public service.
