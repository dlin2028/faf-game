# T726 · Movement after leaving XSB0201

Keep the [T722 inputs](2027-01-01-factory-clearance.md), script
schedule and controller measurements, and extend both steady and
paused cases to beat 750. Use separate scripts and recordings.
The original final poll at 548 showed both products in motion.

Read the factory's current rally XYZ after the rally order, at the
start and end of production, and through the last available poll.
Use both observed and issued coordinates for displacement. Do not redirect
the product. Verify the previous common markers up to and including
tick 548 against T722. The longer script has its own end marker.
Stop the new observations at tick 749 after the last poll at 748.

For each schedule report the move-off call, detach and measured
unblock separately. Track motion changes through the final Stopped
notification after the rally movement. Distinguish a decelerating
unit from a stopped one. Report the first subsequent poll with
unchanged XYZ through the end, requiring ten or more polls, the
last orientation, clock state and remaining horizontal distance.
A stopped product far from the rally point can indicate a stall.
Do not assume exact centering on the goal.

Compare the paired ordinary and observed scripts and both readers
using the T722 rules. Reject a changed command, short trace, missing
product or changed point binding. Preserve missing stored reports,
post-playback differences, earlier holds and any unresolved arrival.
Credit movement only when a completed, released product moved under
an actual rally order.

In the initial observation the rally getter returned the default
position south of the factory. The moving product followed the
issued east order. Keep both values. Use the issued point to test
the direction of progress, and report distances to the issued
point and to the getter. Only compare the two APIs as equivalent
when the measurements support it. Neither position alone
establishes which value a consumer received.

The factory begins with a default rally five units south. In this
case the rally order adds an east destination to the queue. The
getter reads the first queued point. At the first point the two
exits are equally near. Use the first declared (+90 east) on this
tie. Track both legs in order by the closest observed approach to
the south point before the final stop and the subsequent approach
to the east destination. Measure each distance on the horizontal
plane. Do not replace the original rally order or clear the queue.
