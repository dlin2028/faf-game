# T433 · Target points during ordered fire

In the T425 [coverage report](../../tools/differential/README.md) for sim-97,
seven named target
slots have different local transforms. Resolve all seven using the
[control table](../v2/attachments/controls.tsv) and the matching
[model identities](../v2/attachments/roster.tsv). Also use the five
target slots on UAB0101 as a control. Include each numeric ancestor
from slot zero and the resolved model scale. A declaration or a
diagnostic query alone cannot establish the engine's target choice.

| Target | Slots in numeric order | Comparison |
| --- | --- | --- |
| UAB0101 | 18, 19, 20, 21, 31 | Control |
| UAB1104 | 8 | Ring under 1 |
| UEB2401 | 6, 7, 8, 9 | Four direct children of root |
| XRB3301 | 4, 5 | TargetBone03 precedes TargetBone02 |

## Commands

Keep the [T338 firing setup](../../tools/differential/FIRE.md) including
army order, power supply, seed, commander holds and 200-state cap.
Use a single UEL0202 at (112,16,96) on the flat field, on hold
until ordered. At tick 20 place the target on hold, unrotated.
At tick 23 change the attacker to fire state 2 and issue one
entity attack. The second approach delays that order to tick 43.
Measure health at 21, 50, 100, 150 and 198. Finish markers at
199 and compare the completed state at 200.

| Approach | Initial attacker heading in degrees | Target offset X,Z |
| --- | ---: | --- |
| East | 0 | +9,+12 |
| West | 135 | −9,+12 |

Generate ordinary and observation arms for each case. Reject changed
identity, target roster, approach, schedule, probe flag, attacker,
position or field. Require a positive, in-range firing path. Check
that the command and all common markers, states, checks, views and
entries agree between arms. Retain both comparisons even when one
fails. Preserve earlier scenario bytes and identifiers.

## Observations

Keep the normal firing logic. In the probe only, on each projectile
request capture the actual target identity and the weapon's reported
world aim position if available. Record unavailable values explicitly.
For a live intended target record its body XYZ and quaternion (Lua
XYZW reordered to WXYZ). Read each member of its complete target
paths in increasing slot order, including the root. Use world XYZ and
the positive local Z direction in world axes. Preserve missing slots.
Keep the normal before and after shooter measurements, projectile
birth position, WXYZ and velocity. Track shot serials and target IDs.
Count no launch and unsupported reads as missing evidence. Distinguish
script ticks from completed states and preserve the first unequal
stage, field, entity and launch inputs.

Validate the comparison by changing a target point in a disposable
observation and requiring the exact slot and field to fail. Compare
the seven leads against controls with real firing, then isolate changed
simulation inputs before accepting a causal claim. An equal projectile
birth cannot rule out later effects. Separate model loads, measured
geometry, reported aim positions, projectile behavior, live states,
computed checks, stored reports and shutdown differences. Leave
unobserved controller phases and hidden engine choices open.

## Isolated changes after the east runs

Sim-97 differed on the three lead structures. The east control
matched. The weapon position identified UAB1104 slot 8 on all 12
launches, UEB2401 slot 7 on 30 and XRB3301 slot 4 on 16. The
opposite approach is a separate check.

Start with sim-97. Keep body transforms, roots, independent artwork,
geometry, controller implementation and heading. Use the
signed unscaled [XYZ and WXYZ values](../reference/fixtures/T433/target-paths.tsv)
in local parent coordinates. Check against the roster's model scale,
the resolved selector and parent before use. Replace UEB2401 6–9
and XRB3301 4–5 directly under 0. Keep the existing action on the
XRB3301 root. Change UAB1104 slot 1 below 0 and attach slot 8 to 1.
Compose each affected bind frame from its measured local transform
and updated parent using the established movement binding.
For this last case also measure the model alone before applying the
[two group 51 channels](../reference/fixtures/T433/uab1104-51-aim-inputs.tsv).
Reconstruct each signed component using [the recorded streams](../reference/fixtures/T433/uab1104-51-aim-values.tsv)
with the usual single-value expansion and frame-order checks. Keep
the header, unrelated tracks, timing and engine interpolation. Bind
in ascending slot order after earlier bindings.

Use one structure per layer. Require the intended ordinary and
probe arms to agree with the reference through the cap. Check
the control and other structures without changing them. Confirm
on the opposite approach. Keep any residuals and the observed
slot choices separate from paths with no measured use.
