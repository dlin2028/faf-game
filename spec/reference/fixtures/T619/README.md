# T619 · Two to eight AI seats on Neroxis 120

Between 31 December 2026 and 1 January 2027 UTC, both [T615 kits](../T615/README.md)
played the Player and reference recordings of each game. All 28
[headless reads](trials.tsv) matched the screened baseline through
shutdown. The 334,664 states include 334,608 live states and 56 shutdown
states. All 6,700 stored reports, 6,708 computed checks and 140 timed army
results matched. There was no unequal state, check or ordered stream.
These counts include four reads of the same seven games.

Each row below gives the observations **per read**. The linked receipts
identify the field, writer, seed, options, players and exact result times.

| Game | AI | End | States | Reports | Checks | Warnings | Script faults |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Default](../T531/default.json) | 2 | 6255 | 6258 | 126 | 126 | 8 | 0 |
| [Free for all](../T537/ffa.json) | 3 | 7679 | 7682 | 154 | 154 | 10 | 1 |
| [Rematch](../T537/rematch.json) | 4 | 6999 | 7002 | 140 | 141 | 10 | 1 |
| [Five](../T541/five.json) | 5 | 19891 | 19894 | 398 | 398 | 106 | 75 |
| [Six, second seed](../T541/sixseed.json) | 6 | 13339 | 13342 | 267 | 267 | 34 | 19 |
| [Seven](../T548/seven.json) | 7 | 12583 | 12586 | 252 | 252 | 31 | 11 |
| [Eight](../T548/eight.json) | 8 | 16899 | 16902 | 338 | 339 | 49 | 16 |

Checks at beats 7000 and 16900 occurred after game end. Neither required
a live writer report. Keep the missing reports in [Teams](../T537/README.md)
and [Six](../T539/README.md) separate. Those two recordings are outside
the seven positive cases. The 992 warnings include 492 previously observed
script faults. The reader still reports them.

## Reproduce

Use the T615 Player and relocated Independent installations with their
verified generated fields. For each private recording, use a new output
directory. Run the last command separately to test the screened evidence
offline with Node 24.

```powershell
node tools/neroxis-recheck.mjs $Kit $Tape $Output
node --test tests/neroxis-recheck.test.mjs tests/neroxis-small.test.mjs
```

1. Match length and SHA-256 to one writer before and after playback.
   Rebuild the request with `rosterPlan`. Match its digest, typed header,
   fixes, seed, armies and source zero. Check the full command region,
   no external orders, unit advances through physical EOF and each live
   report every 50 beats. Compare each report's digest, source, byte
   offset and prior advances against its own writer's report table.
   The two writers differ in report placement starting at beat 150.
2. Verify the installation before and after. Use the pinned headless
   executable with focus −1, normal mounts and a separate profile, vault
   and logs for each invocation. This batch reused one freshly staged
   tool directory, verifying the three pinned files on every launch.
   The individual command stages a fresh copy. Check successful terrain,
   save and script operations, installed content and registration order.
3. Compare Player tapes to the screened `playerOnRef` baseline and
   reference tapes to `refSelf`. Check every state from beat zero to the
   recorded end and both shutdown states. Compare ordered Sync and
   lane bytes, the exact end and each timed result. T531 and T537 omit
   writer stop fields. Use their exit status, terminal observations and
   results, and also check the explicit stop fields in T541 and T548.
   Keep recording bytes, logs, profiles and raw traces private.

The `changed_reads` column counts successful read operations in
[sim-120 change order](../../../reproduction/sim-120-changes.tsv).
Per writer and kit, Five, Seven and Eight read the URA0104 takeoff
clip 12, 8 and 23 times respectively. Five and Eight also read the
URL0402 activation clip and model once each. The other four changed
paths had no read here. These operations leave attachment phases and
transforms unobserved. This test covers replay on two installations of
the same local headless reader. Fresh live games, isolated standalone
operation and ordinary lobby and desktop exchange remain separate.
