# Fire a counted missile from a commander upgrade

Extend [the gate launch correction](2026-12-27-gate-launch.md) with
two independent, unweighted sockets. Use [sim-41](../reproduction/sim-41.md)
as the baseline. Keep the nine packages, engine, maps, actions, economy,
other model controls, visual parts, skins and authored clips unchanged.

## Which orders need these points

A specification reviewer rechecked the [T01 identities](../reference/fixtures/T01/pins.tsv)
and [T06 selection](../reference/fixtures/T06/access.tsv) on 27 December.
The [declared weapons](../inventory/attachments.jsonl) and
[slot checks](../inventory/attachment-reference.tsv) identify two
back-mounted launch points. The upgrade enables the weapon. A fresh
commander cannot use it. Building one round and ordering a tactical
strike exercises the native muzzle lookup and launch. See scfa-re
`CCommandLuaFunctionRegistrations.cpp`, `CUnitFireAtTask.cpp` and
`UnitWeapon.cpp` in the [pinned engine](../reproduction/pins.json).

| Unit | Enhancement | Weapon | Socket | Slot | Parent | Scale |
| --- | --- | --- | --- | ---: | --- | ---: |
| UEL0001 | TacticalMissile | TacMissile | Back_Upgrade_Muzzle | 22 | Back_Upgrade_B01, 7 | 0.105 |
| XSL0001 | Missile | Missile | Back_Missle | 19 | Torso, 3 | 0.05 |

Keep case and spelling, including `Missle`. The UEF bracket follows
torso 1. The hatch slides separately. The Seraphim point follows its
torso directly, independently of the visible upgrade. An optional
ambient request for Body does not define the muzzle and supplies no
basis for changing slot 1. The subsequent UEF nuclear conversion uses
the same socket. Verify a separate nuclear order before claiming it.

## Neutral launch frames

The reviewer expressed the upright launch axes and offsets relative
to the existing generated parents. Compose only the selected neutral
chain in the reference measurement. Invert the generated parent pose
to express that result in its local space. This compensates for the
different independent body heights. Use the following model units
and scalar-first rotations. Round each input component once to
binary32. Scfa-re applies the indicated scale and current parent pose.

| Unit | XYZ | WXYZ |
| --- | --- | --- |
| UEL0001 | 0.0117896004, 0.398159474, 0.288246930 | 0.707105696, −0.707107782, −8.65412460e−7, 7.58644433e−7 |
| XSL0001 | −0.309082001, 16.6987953, −5.57097435 | 0.707106709, −0.707106769, 0, 0 |

At identity heading expect approximate world displacements
(0.00123791, 1.71380692, −0.31053395) and
(−0.01545410, 2.00093978, −0.27854872) respectively.
The points face up. These constraints do not specify a walk.

At level zero only, require 29 and 25 slots respectively. Use the
existing unused root child `Lug` plus the decimal slot number.
Reject an occupied slot, children on the point, unexpected parent
name or an existing part weighted to the socket. Compose its neutral
frame with the parent's rest position and pitch. Recompute its
inverse bind with the normalized world rotation. Keep unrelated
slots, child order, coarser models and all motion files intact.

## Reproduce the failure and check the correction

Use the [T113 field](../reference/fixtures/T113/method.md), inputs from
`40-urs0201-air-auto-34` and a separate normal run per row.
Keep both initial commanders on state 1. On tick 5 create the test
commander for army 1 at (64,16,80), on land, identity orientation
and state 1. For each X in 32, 48 place UEB1301 at (X,16,104)
then UEB1303 at (X,16,120) for army 1. Give army 2 a UEB1101
at (144,16,80). Keep ordinary production and consumption.

On tick 8 set the shooter to state 2 and issue the enhancement task.
Check once each tick. When installed and no longer enhancing,
order one tactical round. On the first later tick reporting exactly
one round, issue a tactical strike at (144,16,80). Observe consumption
and target destruction separately. Stop the private exercise at 2800.

Sim-41 installed both upgrades on tick 1409. Both strike orders on
tick 2112 raised an unknown bone error and left the round unused.
The reference spent the round on 2117 for UEL0001 and 2116 for
XSL0001. The target disappeared on 2199 and 2193 respectively.
Require the same launch and impact in the corrected runs. Compare
every shared state, scheduled check, ordered view entry and registry
row against ordinary recorded reference play. Keep missing and extra
rows separate. Report an earlier discrepancy even if the target dies.
Observe ammunition, weapon identity and impact on a separate pass
which must preserve the ordinary streams. Test both mesh encoders,
legacy identities, neutral frame composition and rejected inputs.
No game files, model data or motion samples enter the build from
the measurement system.
