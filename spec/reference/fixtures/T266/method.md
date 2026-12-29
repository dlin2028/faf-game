# A22 · Aim during walk

Join [T251](../T251/method.md) by tick, sequence and callback.
The target is UAL0001 2097152. XSL0101 3145745 fires at its
Head. The [diagnostic prefix](A22Y2519-receipt.tsv) retains 2,539
advances from T246 A22. The read-only observer on the independent
field added the target's controller angles and additional arm
points. The registry, packet entries, state digests, scheduled
checks and T251 victim, point and birth observations agreed with
the earlier T251 run. The reference agrees with T246 through
2539 and all 51 scheduled checks. Two subsequent delivery states
differ from the complete read.

## Controls

1. Use the [model branches](bindings.tsv) and the 29-frame walk.
   Compute the phase from the victim's walk time in seconds.
   Preserve the slot's signed scaled rest when no track binds.
2. Apply the measured [RightDisruptor angles](angles.tsv) after
   the walk. A build controller reports angles but is inactive
   here. The aim controller acquires 3145745 at 2512 and first
   changes heading at 2513. Controller order follows the
   screened functional rules, checked against the poses.
3. Keep local translation. Multiply WXYZ at 1 by the Y rotation
   of the heading. Multiply WXYZ at 15 by the X rotation of
   negative pitch. Use the V2 evaluator's `compose(axis, local)`
   and binary32 sine and cosine of the half angle.
   Accumulate through the parents and compare [140 observations](stages.tsv),
   including the [additional slots](extra.tsv).
4. Sequence 23 is the kill callback. Its [angles](killed-angles.tsv)
   and [additional slots](killed-extra.tsv) belong to the next
   pose. The [14 readings](killed-stages.tsv) agree after adding
   one reported velocity to the returned body XYZ, rounding once
   per component. That translation is inferred from this sample.

Sim-87 reproduces all Head positions through release. Its separate
left branch differs on [33 observations](sim87-differences.tsv),
first at 2511 on Left_Arm_B02. Position and direction agree on
110 of 140 samples through release and 11 of 14 on the later
callback. Slot 10 drives 14 and the unbound 22. All 29 walk
keys differ at 10 and 14. Use the screened [inputs](inputs.tsv)
and [values](values.tsv) for T254 group 76. Substituting just
these keys in the diagnostic calculation restores all 154 pairs.
This comparison establishes an attachment difference even
where the current recording reaches the same outcome.
