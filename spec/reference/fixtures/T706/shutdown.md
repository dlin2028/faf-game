# T706 · Playback and shutdown

Apply the [T616 procedure](../T616/README.md) to all 297 batches.
Both readers agree on [all consumed states, checks, views and entries](consumed.tsv), including
the recorded advances beyond the scripted limits. Neither army has
a resolved result in these short scenarios.

| Scope | States | Computed checks | Views | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Through scripted limit | 1,018,542 | 22,292 | 1,018,542 | 14,743,162 |
| Through consumed playback | 1,047,902 | 22,406 | 1,047,902 | 15,052,213 |

32 of 2,180 recordings match strictly. Another 2,134 differ only after
playback. In 8 of those the reference has more views. Thirteen recordings lack
fifteen scheduled reports. Computed checks agree in all thirteen.
Keep the 2,949 different markers in the URS0201 probe separate from those omissions.

Against [sim-131](changes.tsv) there are 7 strict gains and 3 losses.
Repeat both arms of all 10 affected pairs. All 20 [fresh reads](tail-repeat.tsv)
agree on the live simulation streams. Of the changed verdicts,
One gain and all three losses persist. No repeat loaded either changed action.
Keep these [late rows](tails.tsv) separate from the attachment recoveries.
