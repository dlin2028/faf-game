# T659 · Ground attack and flare diversion

All 12 installed sim-127 playbacks agreed with the reference through
beat 560. Each launcher produced its first round at script tick 315
and received the attack order at 340. The six observed runs sampled
nine real launches. All three undefended targets fell from 9,000 to
3,000 health. All three defended targets finished at 9,000.

| Launcher | Launch | Bare hit | Flare launch | First diversion | Incoming missile gone | Flare impact |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| UAB2108 | 372 | 497 | 476 | 478 | 490 | Air at 512 |
| XSB2108 | 366 | 466 | 444 | 447 | 461 | Air at 480 |
| UEB2108 | 376 | 485 | 464 | 471 | 483 | Projectile at 483 |

## Interpretation

All three defensive launches selected the actual incoming missile.
The first observed diversion flag and the first positive count on the
flare agreed in each run. Each hostile missile subsequently disappeared
without an observed impact. The exact internal trigger and destruction
callback remain unobserved. A lost object alone cannot earn protection
credit. Combine both ordinary recordings, both instrumented recordings,
the bare hit, the defensive launch and the target health contrast.
The [activities](activities.tsv) cover 12 distinct unit and mechanic
combinations. Nine were untested in [T641](../T641/operations.tsv).
Stock production is part of the special order here. No independent
coverage claim is made for resource consumption.

[Installed results](installed.tsv) cover 6,732 states and views per
stream, 183,252 ordered entries, 12,949 markers and all 144 [checks](checks.tsv).
Every recording has a post-cap difference. There were 83 additional
unequal beats in views and entries each, involving 744 entry rows.
Columns ending in Extra count beats and First holds the earliest such
beat. The separate [ordinary and probe comparison](tails.tsv) first
differs on state at beat 571. Both armies remain unresolved at the cap.
These are local diagnostics on a single generated field.

## Reproduction

Follow the [scenario](../../../changes/2027-01-01-tactical-flare.md) and
[runner](../../../../tools/differential/README.md) using family `flare`.
Run the [schedule](schedule.tsv) on Syrtis with seed 9821. The trial
column names the inherited host recipe. The id identifies the actual
case. Keep the [reference](reference.tsv), [identities](identities.tsv)
and [outcome records](outcomes.tsv) with each run. The first candidate
pass stopped in the reporting step before a receipt was written.
The installed measurements above use a complete fresh verification.

Reassemble events by one-based event index for each case. Use the
[common sequence](common.tsv), [bindings](bindings.tsv),
[launches](launches.tsv), [impacts](impacts.tsv), [losses](losses.tsv)
and [projectiles](projectiles.tsv). For the [bodies](bodies.tsv),
[clocks](clocks.tsv), [paths](trajectories.tsv) and [diversions](diversions.tsv),
expand each inclusive tick interval starting at firstEvent and adding
eventStep for each tick. Preserve the decimal strings, WXYZ ordering
and the literal lower-case `nan` for unavailable goals on 47 samples.
The 5,129 path readings describe position and forward direction.
They leave roll unspecified. The [three tests](../../../../tests/differential-flare.test.mjs)
rebuild all 12 traces, verify the paired coverage and check sensitivity
to incorrect inputs. Run `node --test tests/differential-flare.test.mjs`
without any private materials.
