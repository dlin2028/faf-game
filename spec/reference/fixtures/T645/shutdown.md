# T645 · Playback and shutdown

Apply the [T616 procedure](../T616/README.md) to all 261 batches.
Both readers agree on [all consumed output](consumed.tsv), including
the recorded advances beyond the scripted limits. Neither army has
a resolved result in these short scenarios.

| Scope | States | Computed checks | Views | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Through scripted limit | 938,318 | 20,554 | 938,318 | 12,429,544 |
| Through consumed playback | 964,605 | 20,668 | 964,605 | 12,703,815 |

28 of 1,956 recordings match strictly. Another 1,918 differ only after
playback. In three of those the reference has more views. Ten recordings lack
eleven scheduled reports. The computed checks agree in all ten.
Keep those omissions as strict failures.

Against [sim-126](changes.tsv) there are three strict gains and 11 losses.
Repeat both arms of all 12 affected pairs. All 24 [fresh recordings](tail-repeat.tsv)
agree on live output and ordered markers. All three gains disappear on
repeat and ten losses persist. No repeat loads either changed action.
Keep these [late rows](tails.tsv) separate from the five launcher fixes.
