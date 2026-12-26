# URL0001 stationary pitch allocation, 26 December 2026

Preserve the F7 fixed seat, two authored corrections and rotating reach. Interchange which correction acts on the parent and which acts on the torso. The smaller negative correction now acts at the base and the larger positive correction travels with the local yaw control. Retain the usual scalar-first quaternions, with only the X component nonzero apart from the scalar.

| Slot | X trim, units of 2⁻²⁵ | Local translation in world units |
| --- | ---: | --- |
| Base, 0 | −5 | 0, 1.32288, 0 |
| Torso, 2 | 8 | −0.0000004, −0.15688346, −0.05862635 |

Compute the new seat in model coordinates by rotating the F7 torso translation about X by the old base pitch minus the new base pitch. Each pitch is twice the arctangent of that joint's quaternion X component. Round the compensated coordinates to binary32. Dividing the displayed translations by 0.16 and rounding gives those same words. Keep the F7 collar, lens, gait origin, parents and skin. Recompute the inverse bind matrices and express other torso children in the adjusted frame as before.

With a stationary heading both corrections act around X. Swapping the two terms preserves the generated beam in real arithmetic. With a local turn the natural grouping is to combine the torso trim and the yaw first. Each product then rounds before combination with the parent. Reassigning the terms can change the small transverse components and the final cancellation in the horizontal component, even when the real rotation is the same.

For validation, retain every public signed comparison, including failures. Project the same measured horizontal turn through both assemblies, first converting the angle to binary32 and separately using its nearest whole degree before converting to binary32. Also report double argument controls. The whole-degree comparison is specific to these synthetic starts. Never choose angles per row. Check on which rows each uniform convention independently reproduces the measured F7 pose, then whether the corresponding F8 projection agrees with the public comparison. A row for which only one convention works remains conditional on that convention. No generator uses these observations, angle conventions, time or case names. Native yaw, other attachments and movement remain independent checks.
