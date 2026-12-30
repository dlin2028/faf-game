# T463 · One step in muzzle Z changes three projectile states

Follow the [test recipe](../../../changes/2026-12-30-turret-trials.md)
and [one-action procedure](../../../changes/2026-12-30-rear-turret.md).
The independent case generator reproduces all nine case files
under `cases/` in the [reference index](pair/pins.tsv). Keep
recordings, unscreened logs and game assets private.

## Observations

At the initial heading both arms match the expected behavior.
Changing only the starting yaw to +0.6° exposes the first unequal
world point at tick 8 and the first unequal projectile at 11.
The [first release](pair/first.tsv) shows the opening action at
phase 18 underneath the root motion. The projectile starts one
binary32 step away in Z. The discrepancy persists at completed
states 11 and 12. At the contact face both Z values agree but
Y differs by one step. Entry 10000000 disappears at 14 on both
arms. See the [trajectory](pair/trajectory.tsv) and
[controller ordering](pair/measurements.md). Later launches agree.

## Isolated verification

Each arm in the [comparison](comparison.tsv) uses the same
recording for all three conditions. The unmodified sim-101
provider matches two of four live trials. All 16 checks match,
including those on the two failing runs. The rotated probe
also differs on 17 ordered events. The two [single-action
substitutions](intervention.tsv) recover all four trials.
Each matches 644 states and views, 16 checks, 7,704 ordered
entries and every live marker. None matches both tails on all
four recordings.

Restoring the slot 17 channel suffices for these observed shots.
The [saved locals](pair/locals.tsv) also distinguish slots 25
and 57. The full intervention restores all three. Preserve the
other 51 tracks, including the paths shared with T444. No changed
damage, victory or later-shot outcome was observed.
