# T667 · Playback and shutdown

Apply the [T616 procedure](../T616/README.md) to all 275 batches.
Both readers agree on [all consumed output](consumed.tsv), including
the recorded advances beyond the scripted limits. Neither army has
a resolved result in these short scenarios.

| Scope | States | Computed checks | Views | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Through scripted limit | 977,794 | 21,398 | 977,794 | 13,904,704 |
| Through consumed playback | 1,005,669 | 21,512 | 1,005,669 | 14,199,397 |

28 of 2,072 recordings match strictly. Another 2,032 differ only after
playback. In 8 of those the reference has more views. Twelve recordings lack
fourteen scheduled reports. Computed checks agree in all twelve.
Keep those omissions as strict failures.

Against [sim-127](changes.tsv) there are 5 strict gains and 5 losses.
Repeat both arms of all 9 affected pairs. All 18 [fresh recordings](tail-repeat.tsv)
agree on live output and ordered markers. Of the changed verdicts,
2 gains and 4 losses persist. No repeat loads any changed action.
Keep these [late rows](tails.tsv) separate from the live recoveries.
