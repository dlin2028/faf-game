# T677 · Seven Neroxis 1.23.0 fields on sim-129

[Player and relocated Independent](verification.tsv) each reproduced
both native writers of all fifteen AI games. [All 60 reads](trial-readers.tsv)
matched the earlier [two to eight](../T619/README.md) and
[nine to sixteen](../T615/README.md) seat results. Both installations
retain 68 scenarios. Their 6,652 common files match by path, size and
digest. Player has 14 additional files.

| Measurement | Across both writers and both readers |
| --- | ---: |
| States through game end | 880,416 |
| Additional shutdown states | 120 |
| Computed checks | 17,636 |
| Recorded reports compared | 17,628 |
| Timed army results | 540 |
| Desyncs | 0 |
| Previously observed script faults | 2,216 |

Each of the [135 army results](outcomes.tsv) repeated four times.
Rematch and Eight have a scheduled shutdown check after the last
reported beat. The script faults recur with their earlier counts.
The [two incomplete games](../T634/README.md) remain outside this set.

## Which changes ran

The [17 action files](paths.tsv) changed between sim-124 and sim-129.
In the AI panel, [installation access logs](reads.tsv) show **1
distinct files** and 4 read requests. Counts agree across
installations for every recording. File access alone does not show
that a control changed an outcome. The other 16 paths still
need coverage in this panel.

Both installations also read both writers of T530 m01, T530 m02 and
T533 m02. These [12 local host and guest reads](peers.tsv) matched
3,232 live states and 72 checks. The [later local match](../T688/README.md)
is separate. These measurements leave ordinary service admission and
isolation from the original installation open.

## Reproduction

Follow the [sim-129 contract](../../../changes/2027-01-01-seven-fields-129.md)
and [T615 procedure](../T615/README.md). Use fresh sim-129 bases,
the same seven generated fields in order and the commands
`install-129`, `verify-129` and `check-129` in place of the sim-120
versions. Relocate Independent before checking it. Use a fresh path
per kit and private AI recording, and a separate output per peer tape.

```powershell
node tools/neroxis-recheck.mjs $Kit $Tape $Output
node tools/compare-replay.mjs syrtis-peer $PeerTape $Player $Moved $PeerOutput
node --test tests/neroxis-129.test.mjs tests/neroxis-129-playback.test.mjs tests/neroxis-timing.test.mjs
```

## Grouping repeated scans

The results above used the individual route. The optional
[T698 reader](../../../changes/2027-01-01-grouped-neroxis-reads.md)
checks the entire installation before and after a group. It keeps
a recursive watcher active across both scans and all reads. Each
recording still gets its own game process and profile. Use two or
more distinct admitted recordings, a new group directory for fresh
reads and the same directory for review. The group has no accepted
partial result if any check fails.

```powershell
node tools/neroxis-recheck.mjs --grouped $Kit $Group $First $Second
node tools/neroxis-recheck.mjs --grouped $Kit $Group $Second $First --review
node --test tests/neroxis-group.test.mjs tests/differential-group.test.mjs
```

In [four fresh sim-124 reads](grouped.tsv), Player read the Player
tape first. Independent read the reference tape first. Each used
both native recordings of the default game. All four state, check,
lane, synchronization and blueprint digests matched their
[individual controls](../T635/trial-readers.tsv). The reader
produced 6,258 states including shutdown and 126 checks without
a desync each time. Reviewing each group in reverse reproduced
the complete receipts. The group uses two installation scans,
one before playback and one after, for both recordings together.

An earlier review stopped on a notification for the Player
binary directory. Four further attempts stopped on a terrain file,
a map directory, a runtime library and the terrain file on the
other installation. Preserve all five outside the passing set.
Separate Windows watchers identified a last-access update for the
last terrain notification. That observation cannot explain every
notification. Both installations passed full verification again.
All accepted groups ran with the same checks and watcher.
