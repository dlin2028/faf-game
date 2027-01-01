# T621 · Output through playback and beyond

Use the [end-of-playback procedure](../T616/README.md). The [audit](consumed.tsv)
covers all 248 batches. Every recording reaches the last consumed state
with matching digests and complete ordered observations, including the
additional advances beyond the scripted limit.

| Scope | States | Computed checks | Views | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Through scripted limit | 932,310 | 20,406 | 932,310 | 12,193,554 |
| Through consumed playback | 958,183 | 20,520 | 958,183 | 12,447,748 |

Only 25 of 1,924 recordings pass all strict checks. Another 1,889 differ
only after playback. Five of those have a longer reference stream.
Ten recordings lack eleven scheduled writer reports. In one of these,
`fire-coast-east-uab2109-p`, there is no view suffix. Keep the missing
reports even though the computed checks agree. Both armies remain
unresolved in these diagnostic runs. They cannot prove an end result.

Four strict gains and four losses appear in the [changes](changes.tsv).
The [extra output](tails.tsv) starts after the live limit. A [repeat
of both arms](tail-repeat.tsv) retains all live and ordered matches.
Only the T620 probe gain and UEL0401 docking probe loss persist on
repeat. The latter still has three additional views and 30 entries.
Only the T620 pair accesses files changed in this edition. The observation
does not establish a cause for the variable extra output.
