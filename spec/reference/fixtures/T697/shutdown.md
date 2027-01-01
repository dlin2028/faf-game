# T697 · Playback and shutdown

Apply the [T616 procedure](../T616/README.md) to all 282 batches.
Both readers agree on [all consumed output](consumed.tsv), including
the recorded advances beyond the scripted limits. Neither army has
a resolved result in these short scenarios.

| Scope | States | Computed checks | Views | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Through scripted limit | 989,986 | 21,654 | 989,986 | 14,324,036 |
| Through consumed playback | 1,018,290 | 21,768 | 1,018,290 | 14,622,940 |

28 of 2,104 recordings match strictly. Another 2,063 differ only after
playback. In 6 of those the reference has more views. Thirteen recordings lack
fifteen scheduled reports. Computed checks agree in all thirteen.
Keep those omissions as strict failures.

Against [sim-130](changes.tsv) there are 4 strict gains and 6 losses.
Repeat both arms of all 9 affected pairs. All 18 [fresh reads](tail-repeat.tsv)
agree on live output and ordered markers. Of the changed verdicts,
2 gains and 4 losses persist. No repeat loads any changed action.
Keep these [late rows](tails.tsv) separate from the attachment recoveries.
