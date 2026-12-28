# Bounded passenger lift

The [UEA0107 passenger rule](2026-12-28-passengers.md) applies
to UEL0106's 41-sample fold. Preserve the model, the mount
at 13, the clock and the root rotation. Only root 0 binds on
the socket path. The four quaternion corrections and the
two absolute lateral and fore-and-aft values are invariant.

## Measurements

The reference review of 28 December 2026 finds the following
aggregate vertical travel at the root in unscaled model units.
The arithmetic mean is 4.700728625786014 and the population
standard deviation is .286661497086528. The lower limit is
4.058905601501465 and the upper limit 4.868244171142578.
Their midpoint is 4.463574886322022. The earlier motion used
the mean as the midpoint, putting both limits .23715 too high.

## Lift

First isolate the bounds by retaining the old independent
smoothstep, now between the measured limits. Then give the
passenger time to settle before the legs finish tucking.
Use a cubic smoothstep that saturates when the lift has been
completed. Give the lift two fifths of the fold duration to
approach the observed mean and hold the remainder. Require
a monotone lift, bounded travel, and exact constant channels
throughout. Include no measured pose or synchronization time.
Do not alter the release clock.

Compare all 421 states, nine checks and ordered entries in
the ordinary ride. Determine the extent of any residual
discrepancy in transit and after release. Recheck the other
passengers, the ordinary four and the longer games.

## Foot clearance

The lower height left the right sole .00224 world units below
ground at rest in the first independent lift. Give both support
chains a small initial bend. Begin one eighth of the way along
the existing independent leg motion and stretch the remaining
travel across the entire clock. Keep the final angle, joint
translations and root movement unchanged. Require clearance
of at least .003 world units at every key and quarter interval
and an increase in knee and shoe height relative to the hip.
Check the full ride again with this adjustment.
