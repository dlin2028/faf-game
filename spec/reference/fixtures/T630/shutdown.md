# T630 · Output through playback and beyond

Apply the [end-of-playback procedure](../T616/README.md) to all
251 batches. The [consumed streams](consumed.tsv) agree on every
state, computed check, view and ordered entry through the last
consumed state, including advances beyond the scripted limit.

| Scope | States | Computed checks | Views | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Through scripted limit | 933,356 | 20,432 | 933,356 | 12,241,034 |
| Through consumed playback | 959,299 | 20,546 | 959,299 | 12,503,100 |

29 of 1,930 recordings pass all strict checks. Another 1,891 differ only
after playback. Two of those have a longer reference stream.
Ten recordings lack eleven scheduled writer reports, even though
the computed checks agree. Neither army has a resolved outcome in
these diagnostic runs.

Four gains and three losses appear in the [strict comparisons](changes.tsv).
The [extra output](tails.tsv) begins after the live limit. A
[repeat of both arms](tail-repeat.tsv) retains all live and ordered
matches. Two gains persist on the plume and structure probes. Two
losses persist on the firing probe and the pod replacement control.
The third loss disappears on repeat. No repeated case reads either
of the changed actions.
