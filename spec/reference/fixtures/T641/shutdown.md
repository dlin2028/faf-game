# T641 · Playback and shutdown

Apply the [T616 procedure](../T616/README.md) to all 259 batches.
Both providers agree through the [consumed output](consumed.tsv),
including recorded advances beyond the scripted limit. Neither
army has a resolved result in these short scenarios.

| Scope | States | Computed checks | Views | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Through scripted limit | 936,708 | 20,512 | 936,708 | 12,357,554 |
| Through consumed playback | 962,863 | 20,626 | 962,863 | 12,624,195 |

35 of 1,946 recordings match strictly. Another 1,901 differ only
after playback. In eight of these the reference has more views.
Ten recordings lack eleven scheduled writer reports. All computed
checks agree. Keep the missing reports as strict failures.

The [comparison with sim-125](changes.tsv) shows 11 strict gains
and three losses. Repeat both arms of the 13 affected pairs.
The 26 [fresh runs](tail-repeat.tsv) agree through their live limits
and on all ordered markers. Three gains persist, on
`fire-air-390-5-a`, `structure-618-a` and `structure-622-p`.
The other eight gains return to unequal shutdown output. All three
losses persist, on `air-water-421-xsa0304-13-a`,
`industry-advance-shield-a` and `aim514-p`. None of these 13 pairs
loads the changed action. Separate these [late differences](tails.tsv)
from the six restored live cases. No causal link to the action
change was established.
