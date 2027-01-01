# T625 · Output through playback and beyond

Apply the [end-of-playback procedure](../T616/README.md) to all
249 batches. The [consumed streams](consumed.tsv) agree on every
state, computed check, view and ordered entry through the last
consumed state, including advances beyond the scripted limit.

| Scope | States | Computed checks | Views | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Through scripted limit | 932,436 | 20,410 | 932,436 | 12,228,228 |
| Through consumed playback | 958,334 | 20,524 | 958,334 | 12,489,845 |

28 of 1,926 recordings pass all strict checks. Another 1,888 differ only
after playback. Five of those have a longer reference stream.
Ten recordings lack eleven scheduled writer reports, even though
the computed checks agree. Neither army has a resolved outcome in
these diagnostic runs.

Five gains and three losses appear in the [strict comparisons](changes.tsv).
The [extra output](tails.tsv) begins after the live limit. A
[repeat of both arms](tail-repeat.tsv) retains all live and ordered
matches. Two gains persist, the UAB5202 docking control and the
URA0107 ferry probe. All three losses recur, with two changing the
direction of the difference. No repeated case reads any of the
thirteen changed files.
