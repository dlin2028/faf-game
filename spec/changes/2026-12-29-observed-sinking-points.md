# T397 · URS0201 sinking child observations

Replay the first [T395 window](2026-12-29-sinking-variants.md).
The single scout prelude selects ASink03, group 272, on URS0201.
On sim-94 this reproduces a live difference at state 156 in both
jobs and two unequal scheduled checks per job. Replacing the root
alone as specified in [T394](2026-12-29-air-steering-and-sinking.md)
recovers the live states and checks. Two unequal readings survive.
Both are forward vectors. XYZ, the queried root and the measured
parent are already exact.

Apply two additional local inputs to the same signed clock, with
the same binary32 rules as T394. Keep the generated bindings
Leg_L03_B01 and Leg_L01_B01 at numeric slots 2 and 4 respectively,
both directly under 0. Both V2 selectors are unnamed for this
numeric consumer. Resolve using the checked generated slot. Keep
the current generated rest, parent, scale and root. Append samples
in increasing slot order. Preserve the orientation sign and every
fractional interpolation. No additional controller applies.

| Script tick | Query | Slot | Phase |
| ---: | ---: | ---: | ---: |
| 23 | 1 | 2 | 21.589839935302734 |
| 47 | 28 | 4 | 151.12890625 |

Check the [signed stages](../reference/fixtures/T397/stages.tsv)
from both arms through the parent and final XYZ and forward vector.
Reject a wrong selector, source digest, missing sample, sign change
or displaced clock. Run both URS0201 jobs again against the original
recordings with the revised action alone. Verify that the second
ship, XRS0205 using group 346, still agrees. Treat the removed
differences as observed pose differences. The two children have
not independently demonstrated a live desync.
