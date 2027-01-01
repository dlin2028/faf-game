# T674 · Playback and shutdown

Apply the [T616 procedure](../T616/README.md) to all 277 batches.
Both readers agree on [all consumed output](consumed.tsv), including
the recorded advances beyond the scripted limits. Neither army has
a resolved result in these short scenarios.

| Scope | States | Computed checks | Views | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Through scripted limit | 983,890 | 21,526 | 983,890 | 14,122,530 |
| Through consumed playback | 1,011,977 | 21,640 | 1,011,977 | 14,419,518 |

31 of 2,088 recordings match strictly. Another 2,044 differ only after
playback. In 5 of those the reference has more views. Thirteen recordings lack
fifteen scheduled reports. Computed checks agree in all thirteen.
Keep those omissions as strict failures.

Against [sim-128](changes.tsv) there are 8 strict gains and 5 losses.
Repeat both arms of all 12 affected pairs. All 24 [fresh recordings](tail-repeat.tsv)
agree on live output and ordered markers. Of the changed verdicts,
3 gains and 4 losses persist. No repeat loads any changed action.
Keep these [late rows](tails.tsv) separate from the live recoveries.
