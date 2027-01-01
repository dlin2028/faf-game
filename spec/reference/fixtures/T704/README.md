# T704 · Aircraft shooting a ground target

All [20 recordings](comparisons.tsv) agreed with installed sim-130
through beat 400. This includes 8,020 states and views, 180 stored and
computed checks, 96,868 ordered entries and 41,684 markers. All ten
ordinary runs agreed with their observed partners on common output.
The first
unequal view between the original and installed readers appeared at
414. None of these recordings passed strict comparison. No army
result was resolved in the trial window.

Each aircraft moved horizontally by tick 12, acquired UAB0101,
fired and damaged it. The [flight summary](flight.tsv) adds three
observed operations per aircraft to the [T674 snapshot](../T674/operations.tsv).
Use horizontal movement during the attack for this classification.
A change of altitude alone does not count. The [health samples](health.tsv)
show when damage and removal were first observed. They do not
attribute damage to a particular shot.

## Launches

The [14 selected mounts](mounts.tsv) fired through all
[23 muzzle paths](paths.tsv). Of 977 launch calls, 973 created
a projectile aimed at UAB0101. All 973 started at the
queried muzzle with zero immediate velocity. Four calls had no
target, aim point or birth. URA0401 made one at tick 39 on
mount 2. XAA0305 made three at ticks 276, 278 and 280 on mount 1.

URA0401 fired 3, 5, 4 and 4 projectiles from mounts 1, 2, 5 and 6.
The [action reads](inputs.tsv) show ALand on URA0401 and ATakeOff01
on UEA0104. Neither reader loaded the [T367 takeoff action](../T367/requirement.md).
The reader counts follow `#` in each path. Access alone does not
establish playback phase.

In [launch order](launches.tsv), join `before`, `after` and
`target` by reference to [world measurements](poses.tsv).
The selected source points matched before and after each call.
`body` holds XYZ and WXYZ. Each slash-separated point holds XYZ
and the forward vector for the corresponding slot. The birth
columns pack XYZ, WXYZ and velocity XYZ. Read each group of eight
hex digits as a binary32 word, most significant digit first.
A dash indicates an unavailable value.

The [scaled parent transforms](parents.tsv) cover 61 distinct
model slots. The last column identifies static channel membership
in an action read during this run. The observations do not
establish slot quaternions during firing, signed phase, controller
order, masks or individual impacts.

## Reproduction

Use the [air order](../../../changes/2027-01-01-air-direct.md) and
[T450 procedure](../T450/README.md). The generator uses case seed
704. The flat laboratory match uses seed 9821. The reference
recording tool used synchronous logging. The installed comparison
used ordinary single-batch replay. No diagnostic layer was mounted.

```powershell
node tools/differential/main.mjs plan --family strikeDirectPilot --out "$work/pilot"
node tools/differential/main.mjs plan --family strikeDirect --out "$work/other"
node --test tests/air-direct.test.mjs tests/differential-strike.test.mjs
```
