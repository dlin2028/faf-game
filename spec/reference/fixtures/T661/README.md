# T661 · Split missiles and partial protection

All six installed sim-127 runs matched through beat 560. URB2108 finished
one round at tick 315, launched through Projectile01 at 371 and reported
an empty magazine at 372. Both defenses selected and killed the parent,
then selected and killed the second split missile. Both prevented 5,167
damage. Neither protected the full 9,000 HP.

| Guard | First hit | Second hit | Target damage observed | Final HP |
| --- | ---: | ---: | ---: | ---: |
| None | — | — | 6,000 following unit contact at 492 | 3,000 |
| URB4201 | 465 | 483 | 833 at 496 | 8,167 |
| XSB4201 | 470 | 485 | 833 at 494 | 8,167 |

## Distinguishing the returns

The first [kill](killed.tsv) and [launcher notification](interceptions.tsv)
precede a [child](children.tsv) with zero health. This debris appears
before the [split](splits.tsv). The split then creates three one-HP
missiles. Preserve all four returns and all four later snapshots.
At the measured precision each object's XYZ, WXYZ, velocity and goal
agree between creation and that later read. Direct unit contact occurred
only on the bare arm. The defended arms show terrain contacts and a
later reduction in HP. The damage source cannot be assigned to a
specific child from proximity alone.

The [beam](beams.tsv) starts disabled. It hits on the two start ticks,
then receives end requests two ticks after each start. Keep the two
other stop requests with nil selectors. The [interceptor](launches.tsv)
instead launches at 465 and 483 and takes five and two ticks to hit.
The [slider](sliders.tsv) is active at polls 466–483 and 484–502.
The [steering observations](steering.tsv) for the first live child
show maximum 1 at creation, 10 at split +2, 9 at +10 and 8 at +12.
Subsequent reductions in the observed interval occur every two ticks.
These are poll times. They supersede a predicted three-tick interval
for these inputs. No general controller scheduling rule follows.

## Replay and coverage

The [installed comparisons](installed.tsv) cover 3,366 states and views
per stream, 72 computed and [stored checks](checks.tsv), 95,098 ordered
entries and 10,120 markers. All three pairs were neutral through the cap.
The earliest [ordinary versus observed state difference](tails.tsv)
was 570. The installed readers differ after playback in all six cases,
covering 42 view beats and 388 entry rows across 42 beats. Extra counts
beats and First gives the first unequal beat. Both armies are unresolved.
The [nine distinct activities](activities.tsv) were untested in
[T641](../T641/operations.tsv). A protection comparison requires both
paired attacks. Failed controls cannot produce a matched claim.

Follow the [fixed inputs](../../../changes/2027-01-01-split-missile.md)
and [paired runner](../../../../tools/differential/README.md). Use
`--family split` for all six cases on the pinned Syrtis field. Verify
the [schedule](schedule.tsv), [reference digests](reference.tsv),
[identities](identities.tsv) and [outcomes](outcomes.tsv). Retain the
[T659 expansion rules](../T659/README.md) for poses, clocks, paths
and projectile readings. Expand beam, steering and slider rows at
firstEvent plus eventStep times the tick offset. Insert callback rows
at their recorded event indexes. Preserve empty returns and lower-case
`nan` wherever reported. The [regressions](../../../../tests/differential-split.test.mjs)
reconstruct all six ordered hashes and test changes to a parent path,
child count, child position, beam and missile recipients and target
health. Run `node --test tests/differential-split.test.mjs`.
