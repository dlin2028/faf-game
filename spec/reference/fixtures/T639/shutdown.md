# T639 · Playback and shutdown

Apply the [T616 comparison](../T616/README.md) to all 256 batches.
The two providers agree on the [consumed output](consumed.tsv),
including advances beyond the scripted limit. These scenarios have
no resolved army outcome.

| Scope | States | Computed checks | Views | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Through scripted limit | 935,190 | 20,476 | 935,190 | 12,326,396 |
| Through consumed playback | 961,269 | 20,590 | 961,269 | 12,592,063 |

27 of 1,940 recordings match strictly. Another 1,903 differ only
after playback. In four of these cases the reference stream has
more views. Ten recordings lack eleven scheduled writer reports.
Their computed checks agree. Retain those omissions as strict failures.

The [comparison with sim-124](changes.tsv) has three strict gains
and seven losses. Repeat both arms of the ten affected pairs.
All 20 [repeated runs](tail-repeat.tsv) agree through their live
limits, including ordered markers. Only the gain on
`air-water-421-xsa0304-13-a` and all seven losses persist. The
other two gains return to unequal shutdown output. None of these
ten pairs reads a changed model or action. Keep the [late
output](tails.tsv) separate from creation and destruction results.
