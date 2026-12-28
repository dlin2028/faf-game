# Passenger travel limits

Use the [ordinary boarding tests](2026-12-28-moving-passengers.md)
and the [lift correction](2026-12-28-bounded-lift.md). Restrict
this change to passengers with a single moving control and a
fixed root rotation in each action. Do not change
the aircraft, hooks, release logic, body model or command sequence.

## Absolute limits

The specification review on 28 December 2026 supplied independent
whole-action statistics for each varying translation component on
control 0. The units are unscaled model lengths. Round bounds to
binary32. SD denotes population standard deviation.

| Passenger | Action | Axis | Minimum | Maximum | Mean | SD |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| UAL0001 | fold | Y | 58.4045944214 | 89.3051376343 | 86.2532322731 | 7.4600206227 |
| UAL0001 | fold | Z | -3.5528688431 | 2.3494825363 | -3.06060142 | 1.3263968915 |
| UAL0001 | release | Y | 53.194278717 | 89.3051376343 | 75.5086717045 | 15.4797596209 |
| UAL0001 | release | Z | -3.5528688431 | 2.3494825363 | -1.1996437732 | 2.7473484065 |
| UAL0301 | fold | Y | 7.3929891586 | 10.6792964935 | 10.3042336982 | 0.9009405873 |
| UAL0301 | fold | Z | -0.4571663141 | -0.1584111452 | -0.4276596317 | 0.0762858435 |
| UAL0301 | release | Y | 6.2497282028 | 10.6792964935 | 9.0760749088 | 1.820994869 |
| UAL0301 | release | Z | -0.4571663141 | -0.1584111452 | -0.3429363975 | 0.135577972 |
| UEL0001 | fold | Y | 10.4645643234 | 16.0229167938 | 15.4454256281 | 1.3703167447 |
| UEL0001 | fold | Z | -4.0560934167e-8 | 1.3031674623 | 1.167773438 | 0.3399630327 |
| UEL0001 | release | Y | 9.9363193512 | 16.0229167938 | 12.9559666129 | 2.7232068314 |
| UEL0001 | release | Z | -4.0560934167e-8 | 1.3031674623 | 0.6132552415 | 0.6153809663 |
| UEL0301 | fold | Y | 5.6621074677 | 6.3847436905 | 6.320784896 | 0.1608955665 |

Keep the constant components of the [previous controls](../inventory/transport-motion.json).
Three pairs of actions share their highest point and both fore-and-aft
limits. UEL0301 uses a single reversible fold.

## Lift and return

The mean boarding height lies near the upper limit. The mean of
a cubic smoothstep between fixed limits is their midpoint. A smooth
lift over the first fifth, followed by four fifths at rest, places
the mean 90% of the way up. Apply this same rule to all five.
For a separate release take the whole of the short action to descend.
Use the full observed vertical range of that action. On a reversible
fold let the controller handle the return trip unchanged.

Translate the passenger fore or aft as it rises. Choose the direction
of the displacement from the average offset about the midpoint during
boarding. Apply the same direction and range in reverse for release.
Retain both the ordinary leg tuck and the compensation for a lower
hip. Verify that even the intermediate surfaces stay clear of ground.
Keep every constant component exactly. No action time, orientation
series or ordered sample from a reference motion enters these rules.

Compare the independent lift with an otherwise identical model using
the whole duration to rise. Confirm every unit update, especially
the three corrected in sim-56. Score the complete ride through 420
and report every lost state and scheduled check. Keep separate
totals for ordered entries and states.

## URL0001

For this unit the fold and release have distinct frames.
The full-action statistics use the same units and review.

| Passenger | Action | Axis | Minimum | Maximum | Mean | SD |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| URL0001 | fold | Y | 6.946138382 | 9.6631221771 | 9.3530340842 | 0.7448601045 |
| URL0001 | fold | Z | 0.1154252291 | 0.2247314453 | 0.1262209043 | 0.0279108707 |
| URL0001 | release | Y | 7.4381194115 | 10.8821163177 | 9.4897044126 | 1.4376995723 |
| URL0001 | release | Z | -0.1507213712 | -0.0310732927 | -0.1008662918 | 0.0530069692 |

The two intervals overlap in height. Follow the shared-height
rule from sim-56. Use the top of their intersection as the
carrying height and the lower limit of the respective interval
as the low position. Their Z ranges are disjoint. Move toward
the lower Z limit in the fold. Start the descent at the nearest
permitted Z to the carrying range. Preserve each action's
constant X and rotation. Check the beam and passenger entries
separately. Do not align the two local frames by force.
