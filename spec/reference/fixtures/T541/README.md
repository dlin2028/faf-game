# T541 · Complete reports on Syrtis Six

The [rosters and options](../../../changes/2026-12-31-seat-coverage.md)
use the [T538 library](../T538/README.md). Each game has two
original writer files, two self-reads and two opposite-provider reads.
The [private reference map](placement.tsv) and installed map agree.
Both sides generated the map outside the service. All six writers
finished before the safety limit. No writer was repeated.

| Case | End | Live states | Reports per file | Different placements | Winning armies |
| --- | ---: | ---: | ---: | ---: | --- |
| [sixseed](sixseed.json) | 13339 | 13340 | 267 | 213 | 1, 3, 5 |
| [five](five.json) | 19891 | 19892 | 398 | 304 | 1, 3, 5 |
| [open](open.json) | 18275 | 18276 | 366 | 295 | 1 |

Each pair agrees on every live state, scheduled check, result and
build count. All 1,031 reports per provider were present, in order
and correct. Positions first differ at beat 150. Sixseed has 13 more
trailing advances in the reference file. Keep the [first seed's
missing report](../T539/README.md) separate.

All four playback paths reproduced 51,514 states each including
shutdown. They agree on 5,334 ordered registrations, exact Sync bytes
and lane sizes, commander losses, army results and the single
FullShare event. The [interrupted reverse read](five-interruption.json)
of five was stopped below 4 GiB free disk. Its 10,277 complete states
and 108 checks matched. A new reader used the unchanged recording
and passed all 19,894 states and 398 checks. The partial attempt
does not contribute a completion.

## Behavior exercised

* In five, army 3 killed army 4's commander at 15,360. Army 4 lost
  at 15,385. The [scoreboard](scores.tsv) first showed a cap of
  2,000 for army 2 at publication 15,399. The
  [FullShare transfer](transfers.tsv) appeared at 15,488. The
  displayed counts changed from 107 to zero for army 4 and from
  158 to 265 for army 2 on different updates. Individual unit IDs
  remain unobserved.
* In open, [beat zero](initial.tsv) contains 20 new units. At
  publication 16 each army reported one commander, nine structures
  and cap 250. The randomcheat seat selected TurtleMain. The
  random seat in five selected RushMainBalanced. Each used the
  [adaptive brain](ai.tsv). Neither samples all random outcomes.
* Each reader accessed the [terrain, save and script](field-operations.tsv)
  from the correct provider and [read both rock models](blockers.tsv)
  from the FAF environment package. The [run receipts](identities.tsv)
  give executable and input hashes. Native recordings stay private.

The [warning table](warnings.tsv) preserves the 19, 75 and three
script faults per process respectively. Five has one additional
adjacency callback warning on UEB1301 per writer. In open there
were twelve invalid expansion-area lookups and two rejected
enhancements. These agreements leave the engine and AI faults open.

```powershell
node tools/neroxis-rosters.mjs 'out/Neroxis Library' 'out/six-seed2' sixseed
node tools/neroxis-rosters.mjs 'out/Neroxis Library' 'out/five-1' five
node tools/neroxis-rosters.mjs 'out/Neroxis Library' 'out/open-1' open
node --test tests/neroxis-rosters.test.mjs
```

Use fresh destinations. The local command writes and self-reads
each case. Run the [separate provider procedure](../../../changes/2026-12-31-six-player-match.md)
to measure reciprocal playback.
