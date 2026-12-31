# T548 · Seven and eight seats on Syrtis Eight

Use the [T547 build](../T547/README.md), the [two orders of play](../../../changes/2026-12-31-neroxis-eight-games.md)
and a fresh directory for each recording. Preserve both writers'
native bytes and run four reads per game, one with each recording
on each provider. Compare [the launch receipts](identities.tsv),
[mesh and map access](access.tsv), [field operations](field-operations.tsv)
and [mount order](mounts.tsv). Run the installation side with

```powershell
node tools/neroxis-rosters.mjs 'out/Neroxis Eight' "$lab/eight" eight
node tools/neroxis-rosters.mjs 'out/Neroxis Eight' "$lab/seven" seven
node --test tests/neroxis-rosters.test.mjs
```

| Record | Live states | Stored and computed | End | Writer bytes | Reports at different positions |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Seven](seven.json) | [12,584](seven-live.tsv) | [252](seven-reports.tsv) | 12,583 | 98,932 | 192 |
| [Eight](eight.json) | [16,900](eight-live.tsv) | [338](eight-reports.tsv) | 16,899 | 131,367 | 246 |

Both writers agree on every live state and checksum, their headers,
advance counts, authority and non-report commands. In each game the
first unequal byte reflects the position of the report for beat 150.
All four readers agree through shutdown. The totals per route are
29,488 states and 591 checks, including the extra check at 16,900.
Keep the [interrupted reference self-read](eight-interruption.json)
separate. The disk guard stopped it after 5,635 complete state rows
and 108 checks. The available prefixes match. A fresh process finished
the same recording.

## Results and simulation effects

The four odd-numbered armies won at 12,553 and 16,869 respectively.
[Commander losses](events.tsv), [scores](scores.tsv), [AI selections](ai.tsv),
the registry and ordered synchronization streams agree across the
four reads of each game. Count [11 and 16 shared script faults](faults.tsv).
These include construction and AI callbacks. All occurred before the
first victory. Agreement does not resolve the faults.

All 2,850 [placements](placement.tsv) and 16 [blocking placements](../T547/blocking.tsv)
match. The two boulder01 instances use different [root rotations](../T547/blocker-roots.tsv).
The original provider reads that model from its environment package
and the installation reads its own model from content. Compare the
[observed heights](blocker-heights.tsv) at beat zero, including where
the reclaim height differs from the saved prop Y.

Both boulders start with 75 mass. On Seven, placement 2849 disappears
at 4,924. On Eight, it disappears at 5,704. Placement 2850 publishes
16.499998092651367 at 15,507 and disappears at 16,659. No difference
appears in any of the [blocker updates](blocker-reclaim.tsv) or the
[resource streams](resource-checks.tsv) compared in these games.

The full traces stay private. To repeat the digest check, hash compact
UTF-8 JSON arrays of ordered rows. For reclaim, use beat, one-based
running index, entity, publication, mass and XYZ. Use four dashes for
the values after an absent publication. For economy, use the columns
from beat onward in [resources](resources.tsv) on every score publication.
For key order, pair each beat with the serialized event and score keys
in order. The [event extract](event-order.tsv) omits periodic scores.
Seven compares 5,587 reclaim entries and 4,893 resource rows. Eight
compares 12,269 and 6,760.

Both sides used the pinned headless tools with private map inputs.
Ordinary service admission, map delivery and desktop replay exchange
remain open.
