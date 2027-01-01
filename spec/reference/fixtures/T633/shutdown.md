# T633 · Playback and shutdown

Use [T616](../T616/README.md) on all 253 batches. Both readers agree on
all [consumed output](consumed.tsv), including advances past the scripted
limit. These diagnostics have no resolved army outcome.

| Scope | States | Computed checks | Views | Ordered entries |
| --- | ---: | ---: | ---: | ---: |
| Through scripted limit | 934,180 | 20,452 | 934,180 | 12,257,552 |
| Through consumed playback | 960,177 | 20,566 | 960,177 | 12,520,824 |

31 of 1,934 recordings match strictly. Another 1,893 differ only after
playback, including three with a longer reference stream. Ten recordings
are missing eleven scheduled writer reports. Their computed checks
agree. Retain all missing reports as failures of the strict comparison.

The [strict results](changes.tsv) include seven gains and five losses
against the earlier edition. Repeat both arms of all twelve pairs.
All 24 [repeated runs](tail-repeat.tsv) agree through the live limit,
including the ordered markers. Only the gain on turn463-p and three
losses persist on repeat. The persistent losses are plume-460-p,
land-gap-3840-11-2d0d5ca553e4-a and fire-fleet-east-xes0102-a.
None of the twelve pairs reads any changed action. Keep the differences
in [shutdown output](tails.tsv) separate from the deployment correction.
