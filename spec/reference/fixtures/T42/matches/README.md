# Albatross Cut and Whelk Shoals with sim-20

Both new games used the same settings as before. Each reached a team 2 win. Neither fresh reader had a differing live state or computed check. The second replay failed strict verification because it lacked its last scheduled report.

| New game | Live states | Computed checks | Reports present | Result beat | Strict verification |
| --- | ---: | ---: | ---: | ---: | --- |
| Albatross Cut | 18,260 | 366 | 366 | 18,259 | Pass |
| Whelk Shoals | 14,852 | 298 | 297 | 14,851 | Missing 14,850 |

The [fresh ledgers](fresh.tsv) preserve the match identity, army order, engine counts and two reader shutdown samples per game. [Warnings](fresh-warnings.tsv) include five unresolved selector calls per process on Albatross Cut and one on Whelk Shoals. Neither fresh pair produced a missing model warning. [T48](../../T48/README.md) investigates the remaining calls.

## Reading the two unedited sim-11 recordings

| Game | Data in reader | First differing live state | First differing check | Checks that differed | Models read from the set of 16 | Reader end |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Albatross Cut | Model overlay | 14,952 | 15,000 | 32 | 7 | 16,555 |
| Albatross Cut | All sim-20 | 62 | 100 | 330 | 8 | No result |
| Whelk Shoals | Model overlay | 9,355 | 9,400 | 127 | 1 | 15,731 |
| Whelk Shoals | All sim-20 | 62 | 100 | 270 | 4 | 14,851 |

None met the historical compatibility criterion. The only [model read from the overlay](reads.tsv) on Whelk Shoals was UEL0205. That observation narrows the active changed inputs to one model on that run. It does not identify a particular slot or establish a new outcome for other maps. The overlay on Albatross Cut also had 165 [mesh warnings](history-warnings.tsv). It deliberately excluded the later projectile files.

See [setup](../replay.md), [installation identities](builds.tsv), [reader results](history.tsv), [complete comparison intervals](differences.tsv) and [report timing exceptions](notices.tsv). Every unequal check in the common interval had a corresponding native warning.
