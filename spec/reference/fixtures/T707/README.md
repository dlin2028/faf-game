# T707 · Intercepting a moving aircraft

All [20 recordings](comparisons.tsv) matched installed sim-130
through beat 400. Each of the ten ordinary recordings agreed with
its instrumented partner through that beat. Across the two arms we
checked 8,020 states, 8,020 views, 180 computed and stored reports,
82,242 ordered entries and 11,374 script markers. The first
difference between reference and installed readers was a later
view and entry at beat 414. All 20 strict comparisons differed.
Arm-to-arm state differences first appeared at 410. Neither army
had a final result in the measured window.

## Observed behavior

Each [interceptor](flight.tsv) moved horizontally by tick 12,
engaged UEA0107 and damaged it. This adds 30 observed operations
to [T684](../T684/operations.tsv), separate from the aircraft in
[T704](../T704/README.md). The [health readings](health.tsv)
record sample times. Nine targets were dead by the last sample.
UEA0107 survived UAA0104 with 146 health. Individual impact times
and damage attribution were outside the observation.

All [15 selected mounts](mounts.tsv) fired on an airborne target.
Their [15 muzzle paths](paths.tsv) produced 279 projectiles over
280 calls. UEA0107 was airborne for 88 births and on land for
191. The only empty call was XAA0202 at tick 52, with no target,
aim or projectile. Every measured birth matched the muzzle XYZ.
Immediate velocity was zero. Later velocity was outside this test.

In [launch order](launches.tsv), the actor's path points agreed
before and after each call. Join the references in `before`,
`after` and `target` to [poses](poses.tsv). Each body packs XYZ
then WXYZ. Each slash-separated point in path order packs XYZ
then forward XYZ. The birth adds velocity XYZ after its rotation.
Read each group of eight hex digits as one binary32 word, most
significant digit first. A dash denotes a missing reading.

The target's `frame` matched the separately observed body XYZ and
WXYZ in all 279 cases, across 27 distinct poses. The target had
moved west of X = 76 in every reading. All 279 requests returned
an aim position different from both body XYZ and root XYZ.
Body XYZ also differed from root XYZ. UEA0107 has no declared
target slot. These samples do not identify a particular targeting
algorithm or the instant of landing.

The [31 parent measurements](parents.tsv) give scaled local
rest XYZ, unscaled WXYZ and static channel membership. Only
UAA0104 group 37 and UEA0107 group 121 appeared in the [action
reads](inputs.tsv). A count follows each path after `#`.
No active playback phase, mask, slot WXYZ or controller order
was established by these reads.

## Reproduction

Follow the [intercept specification](../../../changes/2027-01-01-air-intercepts.md)
and [T450 procedure](../T450/README.md) for the flat field, case
seed 707 and match seed 9821. The reference recorder used
synchronous logging. The installed reader used ordinary single
batch playback without an overlay. A disk check held the UAA0102
probe before its reader started. It was read from the unchanged
recording once space returned.

```powershell
node tools/differential/main.mjs plan --family strikeInterceptPilot --out "$work/pilot"
node tools/differential/main.mjs plan --family strikeIntercept --out "$work/other"
node --test tests/air-direct.test.mjs tests/differential-strike.test.mjs
```
