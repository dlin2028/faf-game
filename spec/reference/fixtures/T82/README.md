# T82 · Attachment behavior in flight

The [T80 controls](../T80/README.md) leave three differing object
updates on final2. Two of them respond to the UAA0310 model alone
in the [file interventions](../T76/interventions.md). An attached
aircraft and an inactive weapon have different observations despite
matching carrier motion. The earlier [attack test](../T24/attack.md)
proved that placing an independent emitter below the hull restored
three damage schedules. It did not establish agreement of all updates.

## Functional targets

Follow the [gameplay object protocol](../T78/README.md). Observe
only the moving carrier, its disabled gameplay object and the
associated aircraft through their own public position, orientation,
parent, launcher and activation queries. Verify the existing
observations against the original plain passes before relying on
them. Keep the reference read-only and separate from authored work.
Do not query attachment geometry, control transforms, animation
samples or any source model. No position or orientation search
against opaque checksums or view hashes.

On final2, the carrier moves along X and rises while retaining its
heading. Use its ordinary world displacement as a control. Relative
to the carrier, the inactive object sits about 1.2241 above it,
pointing down. The aft aircraft faces backwards about 9.22808 aft
and .20522 up. Retain the existing forward cradle and all art.
Distinguish these independent targets by changing one at a time.
Check for active consequences using the earlier whole-unit attack
measurements in their own protocol before accepting any change.

## Authored trial layouts

Keep slots 13 and 15 as direct children of the airframe on the
independent model. Neither carries geometry. Use the ordinary .04
scale and the coordinate and WXYZ conventions from
[the control design](../../../changes/2026-12-26-launch-controls.md).
Use one new input per trial.

* K01 raises the emitter to (0, 1.224100, 0) in world units.
  Retain the independent quarter turn about X.
* K02 keeps the current emitter intact. Move the aft cradle to
  (0, .205219, −9.228081). Use (0, 0, 1, 0) for its half turn.
* K03 combines these two changes. Check the two individual
  footprints for overlap and require the combined run to reproduce
  their union. Compare the public response, including residual
  components and signed zeros, before proposing finer control.
* If the observed targets need a small angular trim, use the direct
  body's error relative to the desired world behavior. Compose the
  correction as a local rotation with a constant, independent offset.
  Use a second heading and placement to test it. Do not select a
  layout by replay digest, a field-dependent switch or modifying
  the previous forward attachment.

For the aft-facing or compound rotation use a general inverse bind.
From a normalized rest orientation (w,x,y,z) form the three rows
of the active rotation matrix R. Store the row components in order
as three consecutive triples, each followed by zero. The final
triple is −Rᵀ times the rest position, followed by one. Round on
writing. This is the same layout as the inverse pitch formula when
y and z vanish. Leave the stored local quaternion unnormalized.
Change no other bind or control. Preserve the rejected designs.

Run the unchanged private final2 recording with its two stored
checks for each reference and substitution, and repeat it with
the T78 observer. Require equality through every byte of all five
files between each observer and the corresponding plain pass.
Retain short output separately. Check the actual successful inputs,
before and after identities, registrations, script faults and the
complete stream boundaries. Compare all ordered entries, including
unrelated updates and the tail. Run a separate comparison on the
combined standalone installation before making any broader claim.

## Further tests

The [direct trim](trim.md) and [two new placements](reserve.md)
tested the first successful fixed heading. The [shared support](support.md),
[engine rounding calculation](rounded.md), [consecutive observations](precision.md)
and [revised aft displacement](aft.md) led to K07.
[Flight findings](flight-findings.md) compare all seven alternatives.
The [startup cases](start.md) and [ordinary attack cases](attack.md)
retain independent checks of earlier behavior. Both K06 and K07
[passed all 19 live regressions](regression-findings.md). The
[reconstruction procedure](../../../changes/2026-12-26-full-frame.md)
uses the original authored forms and measured gameplay results.
