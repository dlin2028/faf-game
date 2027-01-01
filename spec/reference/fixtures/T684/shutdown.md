# T684 · Playback and shutdown

Apply the [T616 procedure](../T616/README.md) to all 280 batches.
Both readers agree on [all consumed output](consumed.tsv), including
the recorded advances beyond the scripted limits. Neither army has
a resolved result in these short scenarios.

| Scope | States | Computed checks | Views | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Through scripted limit | 986,176 | 21,574 | 986,176 | 14,200,082 |
| Through consumed playback | 1,014,344 | 21,688 | 1,014,344 | 14,497,772 |

30 of 2,094 recordings match strictly. Another 2,051 differ only after
playback. In 5 of those the reference has more views. Thirteen recordings lack
fifteen scheduled reports. Computed checks agree in all thirteen.
Keep those omissions as strict failures.

Against [sim-129](changes.tsv) there are 6 strict gains and 7 losses.
Repeat both arms of all 13 affected pairs. All 26 [fresh reads](tail-repeat.tsv)
agree on live output and ordered markers. Of the changed verdicts,
0 gains and 6 losses persist. No repeat loads any changed action.
Keep these [late rows](tails.tsv) separate from the attachment recoveries.
