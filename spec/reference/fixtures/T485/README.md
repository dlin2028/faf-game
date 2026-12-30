# T485 · Naval fire on the beach

Use [the two schedules](../../../changes/2026-12-30-fleet-guns.md)
with the [paired runner](../../../../tools/differential/README.md),
seed 9821 and [installed sim-104](../../../reproduction/sim-104.md).
Use fresh destinations and the same pinned engine for both providers.

```powershell
node tools/differential/main.mjs plan --family fleetEast --out C:/lab/east
node tools/differential/main.mjs plan --family fleetTurn --out C:/lab/turn
node --test tests/differential-fleet.test.mjs tests/fleet-ledger.test.mjs
```

All [112 trials](trials.tsv) agreed through beat 200 on 22,512 live
states and views, 560 checks, 335,352 ordered entries and 48,640
markers. The observer left the common behavior unchanged in all
56 pairs for both providers. No result was recorded by the cap.
The observation digest covers the marker table with a header and
one LF after every row.

The [reference tally](fleet.tsv) compares ordinary and observed
readers. Their tails differed in 52 pairs. The cross-provider
comparison in trials.tsv passed both tails in two runs. The remaining
110 first differed in row presence after the cap, earliest at 213.
There were 789 unequal view rows and 9,256 unequal entry rows.

## What fired

Each direction exercised the same 42 of 105 runtime mounts on
20 surface and eight submerged actors. Of 56 target histories,
54 showed a health decrease and two lost the target between
samples. At tick 198, 24 were dead, including 21 already gone.

The [ordered calls](launches.tsv) give the source body, numeric slot
at the named muzzle, forward vector, aim point and returned projectile.
Each value is a binary32 word. Rotations use WXYZ. V is the reported
velocity at creation. The muzzle query agreed with its pre-call slot
on all 914 requests. All 912 returned positions matched the muzzle.
On XSS0304, call 12 had no target, aim point or returned projectile
at ticks 146 and 151 respectively. UAS0302's east-facing front
turret returned a projectile at tick 81 despite reporting no current
target or aim point. On XES0307, mount 3 requested
Projectile01, 04, 02 and 03 at slots 10, 8, 9 and 7 in both schedules.

The 39,329 point samples measure XYZ and forward. Full slot rotations
and controller order remain unobserved. The 63 mounts without calls,
the ten excluded actors and other orders or terrain require separate
coverage. A missing projectile call cannot rule out a beam.
