# T92 · What changed on a small independent map

**The initial state, scheduled checks and published views measured
different effects.** A flooded patch far from both starts changed only
the initial state. Moving a single deposit changed that state and one
published update. Only a change under a start or a horizontal start
move changed a scheduled check.

These 18 local trials used a new [256 by 256 field](README.md),
two AI opponents, sim-32 and the pinned FAF 3840 inputs. Each ended
at the cap of 75. The old stock maps and original game data played
no role. The result describes these starts, this seed, this focus
and this interval.

## Changes relative to B

Each number counts unequal live rows. A changed entry means a
different value at the same beat, lane and ID. The lane counts,
entry keys and order remained the same. The army column is the
army field in the army 0 view packet.

| Change | States of 76 | Checks of 2 | Packets of 76 | Army | Entries |
| --- | ---: | ---: | ---: | ---: | ---: |
| Same input T or one preview byte P | 0 | 0 | 0 | 0 | 0 |
| First start x shifted by 4, X | 76 | 1 | 76 | 76 | 121 |
| Remote depression D or water enabled W | 0 | 0 | 0 | 0 | 0 |
| Depression under first start G | 76 | 1 | 76 | 0 | 121 |
| First start marker y changed, Y | 0 | 0 | 0 | 0 | 0 |
| G with matching marker y, GY | 76 | 1 | 76 | 0 | 121 |
| Remote depression and water, DW | 1 | 0 | 0 | 0 | 0 |
| First mass marker moved by 4, R | 1 | 0 | 1 | 0 | 1 |

G and GY agreed on every compared live row. Changing this marker y
neither caused the G difference on flat ground nor reversed it on
the depression. X and G differed on every live state. Their changed
entries are updates in lane `e`. The differing scheduled check was at
50 in each case. The beat 0 check agreed across all 18 attempts.

## Two predictions failed

1. **Remote water.** D and W each matched B. DW changed state 0.
   [Fresh controls](transfer.md) repeated B, DW, D and W in that
   order and matched their own first measurements. After fixing
   the revised prediction, XDW against X also changed only state 0.
   The result transferred to the altered start. The navigation
   counters changed on DW, DW2 and XDW only. Land pathable leaves
   rose from 256 to 336, and two other layers became active.
   The measurements cannot distinguish contact, depth, shoreline
   and navigation effects. [T94](../T94/README.md) varies depth
   and location independently.
2. **Deposit position.** Moving a mass marker did affect state 0
   and changed update `e 2ff00000` on that beat. Beats 1 through
   75 were equal. B3 and R2 reproduced B and R. The update ID
   alone does not identify an actor. A second deposit type or
   site would test the limits of this observation.

No evidence here establishes that a stock field with similar
dimensions or counts could stand in for another field. Do not
select independent map content by matching reference digests.

## Verify

Rebuild each [input](results-inputs.tsv) using [the procedure](run.md).
The input table lists the key, generating arm, receipt and five file
identities. Only the staging location changed for publication. Use
the [recordings table](results-runs.tsv) to compare byte lengths,
advance totals, report offsets, source, prior advances, warning counts,
endpoint states, scheduled values and access totals. Repeats retain
their own identities. Fourteen distinct recording identities occurred.
Each role retained seven warnings including the known pre-start
`GetPreference` warning. No attempt establishes fault-free startup.

[Coverage](results-coverage.tsv) separates 1,368 live states, 36 checks,
1,368 live packets and 5,166 live entries from the 135 additional
states, 172 packets and 860 entries. A reader can publish more packets
than state rows while closing. Preserve these rows separately.
[Navigation](results-navigation.tsv) gives labels, neighbors, pathable
leaves, subdivisions and unpathable leaves for each layer, in that
order. Both roles agreed on each tuple.

The independent reduction reproduced all six tables byte for byte.
[Pair counts](results-pairs.tsv) and [first differences](results-first.tsv)
report the union of changed keys, first and last beats and values at
the first difference. Run `node --test` in this folder for the public
reconstruction and consistency checks. Reopening private streams and
verifying the executable and package receipts are separate checks.
