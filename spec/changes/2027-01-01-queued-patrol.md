# T741 · Queued waypoints across a reclaim site

The [T740](2027-01-01-patrol-reclaim.md) engineer automatically reclaimed
the rock with a single patrol order but did not return. Preserve those
cases. Test an explicit return waypoint without supplying further
commands from a polling loop.

Reuse T740 inputs, terrain, controls and comparison rules.
Sample through tick 318, mark the end at 319 and compare through 320.
Retain queue positions as well as command type and depth. Check whether
the completed Patrol moves to the tail before the next leg dispatches,
while each completed Move leaves the queue. Record the observed order
and timing. This longer window is intended to observe two reversals.
Probe BuildingOpenAnimManip explicitly with the standard time, duration,
fraction and rate observations. T740 loaded group 77 but its movement
and work probes omitted that controller. Test a held rate of zero at
precedence 1 and retain absence at any missing sample. Check the
actor root against the static channel with that contribution.
At script tick 12 issue an outward Patrol to the existing destination,
then a second Patrol on the same actor to its original terrain position
(82.5, 36.9453125, 223.5). Do not clear commands between the two. The
control issues two Moves instead of two Patrols to the same points in
the same order. Use ordinary and probe variants of each. Preserve both
issued waypoints, command identities, numbers of commands and transition
ticks. Verify against actual movement and the same uniquely identified
rock. Observe any automatic work, target selection, mass return, first
and last progress, and the state of the prop at the cap.

Measure westward and eastward travel from successive X coordinates
and retain XYZ WXYZ and the queue at each turn. Require travel beyond
the rock before crediting a return. Track ordered crossings below
X 73.5 and above X 79.5, starting from the east. Distinguish a single
return from a renewed outward leg. Do not infer either from the moving
flag, a change of queue length or small motion near a stop. If a
waypoint is not reached, retain the closest approach and the open
condition. A later shot, unit or order must not force an otherwise
unobserved branch. Reject wrong order count, destination, target,
missing crossings claimed as complete, or lost and duplicated polls.
Compare observed trajectory, resource and attachment results separately
from activation of the intended branch.
