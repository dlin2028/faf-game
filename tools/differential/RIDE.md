# T305 | URA0104 transport and URL0001 autonomous launch

Use T113 flat Actor Lab, seed 9821 and cap 360, under REFERENCE.md.
This control adds a delayed acquisition to the earlier air transport
arrival conditions. Keep the rider enabled in both cases. The sole
gameplay input change is the enemy arrival tick, 235 or 280.

At tick 5 create army 1 URA0104 at (112,25,80) Air on hold fire,
then URL0001 at (112,16,84) Land on fire state 2. Issue load at 10
and unload at 200 to (160,16,96). Spawn army 2 XEL0305 at (169,16,100)
on hold fire at the selected acquisition tick. Leave targeting to
the rider. Log issued events, actual attachment and release with seat,
cargo at unloading and before the cap, then end at 359.

Run both scenarios without and with observations. The probe records
URL0001 position and orientation, transport animation seconds, signed
rate and duration when present, plus world XYZ and positive-Z direction
for the V2.2 parent chain 0,2,10,15,22. Capture at attachment, release,
each tick from 225 to 340 before actions and immediately before
CreateProjectileForWeapon. Preserve weapon parameters and return.
At successful return record projectile ID, selector, world XYZ,
WXYZ and velocity components. These are creation-time reads. Later
trajectory changes are outside scope. Missing animation is distinct
from zero elapsed time. Bone direction does not establish roll.

Require the attach and detach callbacks, matching seat, cargo counts
one and zero, a launch on Turret_Muzzle_02 after release, and an end
marker. Compare ordinary and instrumented states, checks, views and
ordered entry lists over beats 0 through 360. Evaluate candidate and
reference profiles separately and retain replay tails outside the gate.
Log numbers at sufficient precision to reconstruct binary32. Use
DIFF|tick|event followed by pipe-delimited fields throughout.

## Marker fields

The ordinary and diagnostic event streams use the same baseline rows.
After DIFF and the script tick, spawn and target contain the new entity
ID, type, and requested XYZ. Load contains rider and carrier IDs.
Attach and detach contain rider ID and seat label. Unload gives current
cargo count and destination XYZ. Cargo gives the closing count. End
has no fields.

The diagnostic rows use a serial scoped to one job. Each pose gives
serial, stage, rider ID, body XYZ, WXYZ, then playback seconds, signed
rate and duration. Each point gives serial, numeric slot, world XYZ
and direction XYZ. The chain is URL0001 (0), Torso (2),
Right_Arm_B01 (10), Right_Turret (15), Turret_Muzzle_02 (22).
Compare with controls.tsv for url0001 and actions.tsv groups 239 and
240. The clock is the rider transport controller observed at sampling
time. It does not report blending weights or weapon aim controller state.

Launch gives serial, weapon index, selector and count of trailing
arguments. Birth gives serial, index, selector, projectile ID, XYZ,
WXYZ and velocity XYZ. The alternative no-shot row omits the projectile
fields. The hook forwards launches beyond the cap without observing
them so the native playback tail can continue on its own schedule.
