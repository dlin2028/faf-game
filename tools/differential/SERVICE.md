# T330 | Repair, reclaim and capture

On the T305 flat field with seed 9821, place three engineers on army 1
at X 96, Y 16 and Z 76, 96 and 116. At X 100 on the same lanes place
three UEB1101 generators. The first two are friendly and the third is
hostile. At tick 5 set the repair target to 300 of 600 hull HP and make
space for a mass return in army 1. Keep all units on hold fire.

Issue a real repair, reclaim and capture in lane order at a selectable
integer tick. Run a full completion control, then clear commands on all
three after a short period of work and allow an idle interval before
reissuing the orders on the original live targets. Record a skipped
reissue if an original object is gone. Keep the actor and inputs fixed
within a timing comparison. T306 command eligibility and V2.2 emission
chains select URL0105 via slots 0,3, UEL0105 via 0,3,4,5,12 or XSL0105
via 0,1,2,4. Each has build rate 5 and a 5-unit build range. Reject
unsupported actors, fractional ticks, empty intervals, out-of-order
commands and test windows too short to observe work.

Record ordered input markers and common checkpoints of the three
original targets and current owner census. In the diagnostic pair
observe each tick, using the actor work state and actual focus ID,
actor and target progress, target HP, army, position and economic
indicators. Observe body orientation and build-effect points on the
parent chain. Distinguish a sampled declared point from a beam call.
Use exact round-tripping numerals. Keep script ticks distinct from
completed simulation states.

A valid control must show work and restoration of the repair target,
the reclaimed structure disappearing and a captured structure on the
same site under the new army. Presence on that site is checked even if
transfer changes entity IDs. A valid interruption must show active work
followed by actual idle time. Observe what survives or resets on reissue.
Distinguish absence, invalid targeting and unobserved coverage. Check
probe neutrality and candidate parity for the T305 live streams, with
tails and unresolved outcomes separate.
