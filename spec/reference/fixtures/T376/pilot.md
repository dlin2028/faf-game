# T376 · Factory and upgrade pilot on sim-93

The [six trials](pilot.tsv) used [the T376 procedure](../../../../tools/differential/INDUSTRY.md)
on installed manifest `59eef8bb1cf28f90512bec1639194b33d8daf29cd6aae499395e697333943be5`.
The screening baseline `combined357-92` used sim-92, before the sensor
pilots. The [frozen ranking inputs](screen.tsv) list 85 factory and 69
upgrade decisions. The only previously credited actors in that screen
were URB0101 production and URB3101 upgrade.

All three pairs preserved their live behavior and common markers when
observed. Both beach runs match live. All four land runs first differ
at completed state 5. The first changed entry is an update of neutral
entity `5ff00000`, reference `421abe492f022358`, candidate
`5fe09c06de790383`. This precedes the first production order at 12.
Of 7,206 states, 5,584 differ. Of 250,650 ordered entries, 15,268 differ.
There are 112 different checks of 150, none missing, and zero strict
matches including tails. No final army outcomes were established.

The first differing flat-1 point at script tick 5 is UEB0304 slot 0
world X, 52.000019073486328 versus 52.000015258789062. In beach-1
the first difference is UAB3102 slot 0 forward X at script tick 5.
A point discrepancy can coexist with equal live states. See
[T378](../../../../tools/differential/INDUSTRY-ISOLATION.md) for the
separate attribution test.

## Product histories

Source and product censuses and order markers agree across providers.
These are script ticks. A completed factory product must also detach.
Each pause from 31 through 45 has 15 held samples. Each retry removes
entity 8 and starts work on 9 at 77. The held control repeats flat-1
except for the last site, which retains product 8 and 1,368 held
samples through tick 1398 without finishing.

| Batch | Source | Target | Condition | First work | Completion |
| --- | --- | --- | --- | ---: | ---: |
| flat-1 | UEB0304 | UEL0301 | Steady | 15 | 1215 |
| flat-1 | URB0304 | URL0301 | Resume | 15 | 1230 |
| flat-1 | UAB1103 | UAB1202 | Resume | 13 | 929 |
| flat-1 | UAB3101 | UAB3201 | Retry | 13 | 666 |
| beach-1 | UAB0103 | UAS0102 | Steady | 15 | 315 |
| beach-1 | UAB0203 | UAS0203 | Resume | 15 | 189 |
| beach-1 | UEB3102 | UEB3202 | Resume | 13 | 629 |
| beach-1 | UAB3102 | UAB3202 | Retry | 13 | 677 |

The three ordinary runs match all ordered markers. The probes have
21,242, 5,071 and 21,673 unequal markers in flat-1, beach-1 and held
respectively. The 5,071 in beach-1 include 4,964 points and 107 clock
observations. Do not infer placement or clock parity from successful
work completion.
