# T584 · Carrier water points selected with alternate cargo

Use the [T444 carrier observations](2026-12-30-carrier-water.md)
with the existing T422 rider scripts. Two screened helper draws
provide leads, not evidence of which actor read a point. Test
the carrier in each case.

| Carrier | Rider | Earlier losses | Lead | Predicted slot | Script tick | Draw |
| --- | --- | ---: | --- | ---: | ---: | ---: |
| URA0104 | URL0106 | 0 | T519 light | 36 | 274 | 26 |
| URA0104 | URL0303 | 1 | T500 | 40 | 265 | 12 |
| UEA0104 | XSL0101 | 0 | T422 and T444 | 38 via 26 | 265 | 14 |

The third prediction assumes the same preselection draw offset
as URA0104 with XSL0101. At zero-based index 652 the normalized
draw gives 30 for a 59-slot carrier and 38 for 76. Change only
the carrier identity and its corresponding parent table in the
ordinary script. Use no assumed UEA0104 seat. Keep the first
attempt even if the pickup, draw offset or prediction fails.

Generate `carrierSelection` in this order, ordinary then probe
per row. Use case ID `carrier-584-<carrier>-<rider>-<losses>-<a or p>`.
584 identifies this plan. Keep the native match seed 9821, flat
field, actor positions, commander fire states, transport orders, earlier
losses, movement at 100, carrier death at 250 and 500 tick limit
from the T422 input. Preserve the exact ordinary script for URA0104. Use the
rider control route and fold/death observations from its T422 job,
including known or unknown seat. Change only which unit receives
the carrier observation hooks. Require the expected carrier,
rider, field, order, class, capacity, prior losses, role and
identity. Reject extra or inconsistent fields.

Use the T444 parent list of length 59 or 76 as appropriate.
Track the reversed group 120 clock on UEA0104. At each actual selected
carrier point retain the draw, serial, surface side, scaled
parent route, pose XYZ and forward, body XYZ and WXYZ, callback,
offset and result. Distinguish other helper draws. Record both
open and flight clocks and the timing at which group 191 replaces
193. Keep held and advancing phases separate. Supply exact
functional local inputs and controller contributions for any
unequal route, with their order, masks, signs and actual reader
timing. Keep unselected alternatives open. Reconstruct with
the existing T444 arithmetic and unchanged independent art.

Pair reference and sim-116 on untouched recordings before any
diagnostic change. Check state, scheduled reports, ordered
events, numeric positions, controls and removal. Require both
roles to align with their own uninstrumented live behaviors.
Report the first difference and any failed prediction separately.
Never force a selector, alter a draw or change a delivered file
on the basis of a helper call alone.
