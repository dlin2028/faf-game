# Position checks for the stationary controls

Freeze S02 for UEB0304, S09 for URB4201 and S06 for XRB2308 using
the [fixed tests](stationary.md). Run two new arrangements. Do not
tune those inputs on either arrangement. Compare each single generated
input with a new reference pass on the same field. Keep the other
actors and the recording fixed, including the order and number of
allocations in the placement loop.

| Arrangement | UEB0304 on final1 and URB4201 on final3, X Y Z | Turn about Y | XRB2308 on final3, X Z |
| --- | --- | ---: | --- |
| East | 60 16 100 | 90° | 96 224 |
| Oblique | 201 16 111 | 27° | 170 222 |

Move the stationary actor after creation and before sampling in each
script with the ordinary Warp command. Use XYZW (0, sin(θ/2), 0,
cos(θ/2)). In final3 also replace only the coordinates returned from
placement for XRB2308 after allocation, before the creation command.
Continue using surface height and the normal in-game heading for that
unit. Its successor is created before the stationary warp. Verify the
observed position of that successor, the actual stationary position and
orientation, and the launcher or parent evidence where available.

For each field, each arrangement and each treatment, compare clean
and observed passes on the full state, computed check, view, ordered
entry and registration files. Retain and explain any rejected pass.
Check the scenario, replay and data source pins, timestamps, number
of reports, errors and all intervening states. Count through beat 60
and later output separately. Require equality on all five streams for
an isolated match. Keep new reference checks separate from reports
made at the previous placements. An old report may disagree with a new
reference, and a missing report may hide a difference. Check unrelated
changes as well as the targeted objects. These are local placement
tests and do not establish cross-play.
