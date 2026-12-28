# Air transports with fixed hook positions

Repeat the [carrier tests](2026-12-28-transport-hooks.md#verification)
on the other six aircraft that appeared in the [T06 tests](../reference/fixtures/T06/access.tsv).
Give each the same single XRL0302 passenger. Reserve the URL0106
rides until the new designs are fixed. The XRL0302 ride already
agrees on UAA0104 and XEA0306. Leave them unchanged.

## Physical controls

The [bay table](../inventory/transport-bays.json) describes only
the named controls needed to place cargo. Follow the
[UEA0104 convention](2026-12-28-transport-hooks.md#placement).
Each row gives the numeric slot, parent, exact selector,
parent-relative XYZ in world units and rotation WXYZ. Divide
offsets by the decimal model scale before rounding to binary32.
Round quaternion components directly. Preserve signs of zero.
Keep eligibility and reservations in the simulation. A medium
load reserves two small positions and a large load reserves four.

| Unit | Model slots | Small | Medium | Large | Parent of hooks | First differing beat |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| UAA0107 | 11 | 6 | 3 | 1 | 0 | 14 |
| XSA0107 | 16 | 8 | 4 | 1 | 0 | 14 |
| XSA0104 | 42 | 16 | 8 | 4 | 0 | 14 |
| URA0107 | 36 | 6 | 2 | 1 | 6 under 0 | 32 |

The first three aircraft use generated models with no animated
hook paths. Keep the dimensions of the independent hulls and
preserve their exhaust and weapon controls. Apply the root
rotation when placing attachments. Visual clamps must never
create extra choices. Keep all three negative zero components
on UAA0107. Keep the numeric order of XSA0104 selectors even
where suffixes skip.

## Cybran aircraft

Keep the FAF model in `units.nx2`. Its hooks follow the aircraft
origin and one intermediate control. The current actions bind
only a landing leg. Supply the two constant controls on the
path in both [observed actions](../reference/animation-timing.tsv).
Landing uses 146 frames in 4.833333492279052734375 seconds and
takeoff uses 141 in 4.666666507720947265625. Bind `URA0107`
at 0 and `Char01` at 6. Keep the nine hook controls at rest.
Add the listed XYZ and WXYZ corrections in model units to
the rounded rest values. Round once more to binary32. Use
these values for the whole action. Preserve the independent
landing gear movement. Omit any unobserved idle action.

On 28 December 2026 a separate specification reviewer checked
the winning models, declarations, active bindings and whole-action
ranges read-only. All 455 static components on the paths round-trip.
The URA0107 controls have zero span and the same four nonzero
corrections on landing and takeoff. The designs use no measured
motion sequence. Compare all previous carrier and combat controls,
ordinary replays, AI settings and long recordings on the installed
edition.
