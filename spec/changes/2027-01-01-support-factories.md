# T725 · Support factories on generated terrain

Start from the [sim-130 operation inventory](../reference/fixtures/T684/operations.tsv).
Of the factories without observed production there, sixteen are
base land and air support factories. Use [the T479 method](2026-12-30-yard-products.md)
with headquarters present. Keep the [Syrtis map and seed](2027-01-01-storm-replacement.md).
These tests measure production in a fully enabled context. They do
not test the minimum headquarters level, loss of a prerequisite or
online delivery of the field.

## Selection and placement

Read T306 capabilities, build options and economy rows. For each
faction and each of LAND and AIR require exactly one base land-sited
factory per role and tier. Order them as research tech 2, research
tech 3, support tech 2 and support tech 3. Keep the structures and
products of one group on the same army. Place all four with identity
orientation at Z 502. The reviewed footprints and their surroundings
have no mapped prop, marker or resource origin within 12 units on
both horizontal axes. Use the actual post-placement height for
measurements.

| Factory | X | Starting terrain Y | Rally X | Rally Y |
| --- | ---: | ---: | ---: | ---: |
| Research tech 2 | 562 | 36.90625 | 578 | 36.921875 |
| Research tech 3 | 610 | 36.8828125 | 626 | 36.890625 |
| Support tech 2 | 658 | 36.9375 | 674 | 36.9453125 |
| Support tech 3 | 706 | 36.9609375 | 722 | 36.9296875 |

Choose one mobile product of the same faction and domain per factory
with a direct T05 order. Use tier 1 for each research factory and
the source tier for each support factory. Require a positive build
rate and cost. Sort eligible base products by nominal work ticks
(ten times build time divided by source build rate), then by ID.
Choose the first product unused in that group. Reject a duplicate
or a missing edge. Preserve the tier 3 headquarters even on a single
support order. No other build permission is assumed.

## Timing and comparison

Use the T722 energy and mass schedule and both starting commanders
on hold fire. At 5 create the four factories in table order. At
10 append the four east rallies, with Z unchanged. Preserve the
existing default points ahead of those orders. At 12 order one
product at each site. Pause both support factories at 30 and
resume them at 45. Poll before commands. Use the longest nominal
duration rounded up to a multiple of 50 ticks plus 200 ticks.
Keep a final sample two ticks before the limit and an end marker
one tick before it. Preserve the ordinary and observed scripts and
commands separately.

Compare the complete per-tick census and the T479 observations
at creation, progress, pause, completion and release. Record actual
inputs, commands, first changes in ownership, focus and parent,
partial progress, all 15 held samples, later growth of the same
entity, completion and detachment. A factory missing a live
headquarters, a blocked order or a held product that never finishes
cannot pass production. Compare each site's events by entity and
order, then check all rows together. Check sampled XYZ, WXYZ,
slot positions, forward vectors, economy, ordered entries, stored
reports, computed checks and live outcomes. Separate points from
natural calls. Require paired neutrality before counting probe
coverage. Reject altered roles, site order, rally or pause times.
Report the first affected entity, field and input. Keep later output,
non-activation and any remaining unobserved mechanics separate.
