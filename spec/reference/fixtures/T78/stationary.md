# Three stationary controls

## First observations

The public position of UEB0304 at tick 8 was (16, 16, 80) with
no rotation. Its dependent object was 0.35 world units ahead with the
generated model. The reference changes that offset to about 0.52475
above and 0.000017 to one side, with a quarter turn around negative
X. The launcher scale was 0.07. On URB4201 two objects coincided
on each side. The reference centers both above the body with no
horizontal reach and a slightly different pitch. The scale was 0.1.

In the third case, the actor registered as XRB2308 was gone by tick
8. Its dependent unit XRB2309 survived. The projectile parent of
that unit reported the new unit as launcher at tick 5 and later
disappeared. The XRB2309's orientation differed slightly after the
launch. Reading the discarded original actor via its handle caused
an observer fault. Reject that measurement. Repeating with the text
ID captured while it was alive preserved the streams and recorded
the absences. Keep that distinction in the evidence.

## Experiments

Use one independent model per test. Keep all other inputs fixed in
the reference environment. Use the original field, actor order, clip
durations and unedited recording. Check the observer against a clean
pass as in [the protocol](README.md). After any correction, require
the full stream comparison on a clean pass, including later beats.
Check the selected designs together on all affected recordings in
the generated provider.

* For UEB0304 try a downward quarter-turn root with WXYZ
  (√½, −√½, 0, 0). If the original 0.35 world units of forward
  displacement rotate with this coupling, a lift of 0.17475 and a
  lateral correction of 0.000017 should match the measured response.
  Test this and a rotation-only control. Leave the other controls
  facing as before by applying the inverse change to each direct
  child. Preserve all the artwork.
* For URB4201 keep the turret facing the ordinary direction. Center
  the turret 1.2761173 world units above the origin with the terminal
  control directly on that axis. Compare no trim against
  (1 − d, d, 0, 0) at the terminal, where d = 2⁻²⁴. The observed
  difference in X rotation is about d times the launcher's scalar
  component. Keep both dependent objects on the same control. If the pitch
  result differs in the last binary place, test this same trim on
  the turret instead. The public selector calls assign heading to
  the turret but pitch to the terminal. The order of rounding in
  composition can distinguish these choices.
* For XRB2308 test a centered, nearly level root. The small change
  in the observed child's X and Z projects onto a pitch of about d
  in quaternion space, with an inverse sign for the other side
  of the coupling. Compare both signs and scalar 1 against 1 − d.
  Confirm the relationship to the replacement by the resulting
  child state. Reject any new difference among the other entities.

Use the declared scales, round each local translation and quaternion
component to binary32, and update the inverse bind in the authored
design. Use the existing independent mesh encoder to verify that
the rows affected by the change preserve original labels, vertex
and triangle bytes and total file lengths. Leave all original
installation data outside the generator.
