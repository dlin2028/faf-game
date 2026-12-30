# T454 · UAB2204 charge placement during opening

Use [the paired scenario](2026-12-30-charge.md) and
[the screened measurements](../reference/fixtures/T454/control/measurements.md).
This applies to actual requests on the opening anti-air defense.
It does not generalize the omitted-control decision to other actions.

## Reconstruct the effective controls

Start with sim-100. Group 58 on UAB2204 is also loaded as group 38 on
UAA0310. Read [the three bindings](../reference/fixtures/T454/control/inputs.tsv)
by ascending numerical slot. Join the corresponding signed channels
by SHA-256 against [the component table](../reference/fixtures/T454/control/values.tsv).
Require the same model, selector, parent, rest pose, scale, frame count
and V2 channel identity as the measured path. Reject duplicates or
absent inputs. Keep the existing eight animation channels in their
original order. Append only these bindings.

| Slot | Parent | Role |
| ---: | ---: | --- |
| 15 | 14 | Barrel_Left moves the left charge point |
| 16 | 14 | Turret_Right_Muzzle is read before charge dispatch |
| 18 | 15 | Turret_Left_Muzzle follows the barrel |

For each channel emit 66 keys in frame order. Interpret each of
X, Y, Z, W, QX, QY, QZ as an IEEE-754 binary32 word, with W in
the QW column. Preserve signs. Use model units and keep the original
duration word `400aaaab`. Do not bake in aim, scale, parent movement
or tilt. Let the runtime apply the same interpolated opening, aim
and world composition as before. Do not add a name to either model.
The effective mask on UAA0310 must stay empty. The other seven
absent group 58 channels have no demonstrated role in this trial.

## Falsification

On the [paired probe](../reference/fixtures/T454/pair/native.tsv),
sim-100 first differs at tick 10 on slot 15, forward Y, phase
`416fffff`. At 20 the second dispatch differs on the left path.
All 24 left charge points differ in XYZ. Preserve the other 36
requests and all 12 launches. Require the ordered [per-stage transforms](../reference/fixtures/T454/control/stages.tsv)
including slots 16 and 18 and the [early differences](../reference/fixtures/T454/control/first.tsv).
The right point happens to agree on its dispatch ticks but differs
at ticks 13 and 22. Retain those two polls. Compare all 161 states,
four checks, 1,416 entries, the two script variants and recording
pins. Verify the six T451 sea pairs, including UAA0310, before
promoting the change. Reject any additional model or action difference.
