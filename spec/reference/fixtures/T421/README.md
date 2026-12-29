# T421 · Repeated aircraft impacts

The [test design](../../../changes/2026-12-29-aircraft-impact-coverage.md)
uses the pinned scfa-re runtime and the FAF 3840 Actor Lab field.
Generate the paired jobs with [the differential runner](../../../../tools/differential/README.md)
using `plan --family impactPilot`, `impactXsa` and `impactUra`
in separate directories. Use a fresh private reference workspace for
each plan. Run the same job set against each candidate, then combine
the three installed reports with `compare`. Keep the probe next to
its ordinary job. No replay or original model is part of these tables.

The [reference index](index.tsv) gives SHA-256 over each screened
table as UTF-8 with LF. `phase421` maps to `pilot`, `phase421a`
to `xsa` and `phase421b` to `ura`. The three aggregate tables
are here. In each folder, `native` and `paired` identify the
writers, readers and jobs. `through-cap` includes tick 450,
including the last scheduled check. `reads` and `anchors` identify
the selected providers and signed rest inputs. `stages` gives
the body, local chain output, observed XYZ and forward. Rotation
in the composed column is a reconstruction. No aircraft action
was read during these tests. `selected`, `timers` and
`projectiles` record the order of observations.

[Coverage](coverage.tsv) counts a point separately as a timer
selection, parent or incidental read. All 18 differing paths were
selected or contributed as parents. XSA0304 reached all six timer
slots. URA0401 selected 33 of 41, with 37–40 unobserved in every
role. Of the [136 selections](waits.tsv), ten on XSA0304 were
submerged. Each had an additional integer lifetime draw. None of
the other 126 had that draw. All 387 observed XYZ and forward pairs
agree with the parent-chain composition.

## Results through tick 450

[Per-job counts](sim-96.tsv) include first live and first ordered
differences, scheduled reports, and post-cap comparisons. All 34
observer pairs matched within each provider. An ordinary job can
match its events even when the probe detects a different point.
The [layer pins](layers.tsv) identify disposable overrides over
the same sim-96 installation. Each arm hash covers the sorted JSON
array of path, byte length and digest triples with a final LF.

| Comparison | Live | Ordered | Unequal live states | Unequal checks | Unequal entries |
| --- | ---: | ---: | ---: | ---: | ---: |
| Installed sim-96 | 40/68 | 26/68 | 6,970 | 200 | 11,512 |
| Pilot XSA0304 slots 1 and 4 | 6/8 | 3/8 | 344 | 6 | 416 |
| Pilot all four XSA0304 slots | 8/8 | 6/8 | 0 | 0 | 0 |
| Complete applicable rest changes | 68/68 | 68/68 | 0 | 0 | 0 |

In the zero-scout XSA0304 pilot the probe first differs at tick
11 on slot 5. The first state difference follows at 19. The
complete diagnostic comparison matched 30,668 live states and
views, 680 scheduled checks and 256,032 ordered entries. All
reports arrived. Post-cap views differed by 419 rows and entries
by 838, leaving zero fully strict jobs. This finite test ends at a
cap and does not establish match outcomes or ordinary lobby behavior.
