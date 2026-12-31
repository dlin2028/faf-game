# T514 · Natural death and target position

[The experiment](../../../changes/2026-12-31-second-death-targets.md)
isolated one loaded action. On sim-108 the first unequal target getter
at script tick 137 belongs to projectile 92 on the right battery of
UEL0401. Its target is XEL0305 slot 1. Target X differs first. The
[65 changed getters](counts.tsv) cover eight projectiles, 39 reads of
slot 1 and 26 reads of slot 4. The 99 earlier getters match, including
those at the lethal tick 136. The clock starts at 137.

## Controlled comparison

Use the [T468](../T468/pair/README.md) measurement procedure. Generate
the ordinary T343 encounter and its new observation with the same
seed, settings, field and schedule. Place URB1201 at (24,16,124)
and UEL0401 at (92,16,88) for army 1 at tick 5. Use hold fire and
fire at will respectively. Place the opposing XEL0305 on hold at
(100,16,94) at 16. Use identity orientation throughout placement.
Log health at 17, 50, 100, 150 and 198. Preserve the natural damage
and the disappearance at 162. Terminate the script at 199.

The observer binds all nine weapons. Number successful launches from
one. Check the weapon index, muzzle, exit, target and returned object.
Capture each [birth](launches.tsv) before later integration. Each tick
from 124 through 198, sample the victim when present, then each
surviving projectile by launch ordinal. Record a separate absence
marker once the victim disappears. Match a getter to a slot only when
exactly one candidate has that world position at that tick.

The [input identities](pins.tsv) identify the two recordings, scripts
and mounts. Each has [one model and one action read](reads.tsv) for
the victim. The [baseline](compare.tsv) differs on 140 marker rows,
including 75 controls. All 102 launches, 164 sampled projectile poses
and velocities, victim health and the state and entry streams agree.
There is no measured steering or outcome change.

Replacing only the second death action [restores every marker](trials.tsv).
Six earlier T468 recordings that use other actions stay aligned.
The ordinary and observed pair agree on 402 states, ten checks,
402 views and 9,070 entries. Keep differences in [later views and
entries](shutdown.tsv) separate from this interval.

## Exact observations

Read each binary32 word most significant byte first. XYZ is followed
by WXYZ on full transforms. The [228 stage rows](stages.tsv) cover
both providers, ticks 124–161 and slots 0, 1 and 4, including the
terminal hold. They distinguish computed transforms from observed
world XYZ and forward. The [72 saved locals](native-pose.tsv) use
the two pose banks at six completed frames. At script tick 140 the
phase is `41400001` in the later bank of frame 139. The [sampled
random cursors and block digests](snapshot-checks.tsv) agree at all
six frames. The [62 stored references](saved-refs.tsv) agree with
the corresponding direct [projectile getter readings](flight.tsv)
on each provider. A stored reference alone does not prove a read.

## Reproduce

Use the [T305 runner](../../../../tools/differential/README.md) with
the private reference batch as `$work`. Use a fresh folder per run.
Create a one-file layer from the T468 reconstruction for group 308.
Serialize just its path, size and digest triple inside a JSON array
with a final LF in the adjacent index. The index SHA-256 must be
`e6238c0c6d6a7e6bd436cc0ba95be1f2263aa888f64627f0317f29527c6d3d6c`.

```powershell
node --test tests/differential-death-target.test.mjs
$tool = 'tools/differential/main.mjs'
node $tool plan --family naturalTarget --out $cases
$pin = '225bcfd149bf34d3c07fee398c7749decdd169d8697aa0ad256820671990fd78'
$runOptions = @('run','--cases',$cases,'--bin','.tools-build/src','--kit','out/sim-108','--pin',$pin,'--work',$work)
node $tool @runOptions --out $baseline
$digest = 'e6238c0c6d6a7e6bd436cc0ba95be1f2263aa888f64627f0317f29527c6d3d6c'
node $tool @runOptions --layer $layer --digest $digest --out $corrected
```
