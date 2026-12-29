# T428 · Beam origin on the XSL0402 replacement

The T423 S48 recording first differs from installed sim-96 at beat
21265. The focused replay ends after 21266 advances. Its SHA-256 is
`85b04afe4838b9fa4f758e2365fa0be3d26ed490b239d5aad2ecc83efc0d46d6`.
Only entry 1475 (zero based) among 2622 ordered entries differs at this
beat. The affected entity is beam 50500086, following creation of XSL0402
after the XSL0401 wreck. Both sides have cursor 170 and the same body.
No active clip contributed to this read.

Use the signed simulation locals for the two XSL0402 rows below from
[the control inventory](../v2/attachments/controls.tsv). The seven
words in each row are binary32 XYZ followed by WXYZ.

| Slot | Name | Parent | Unscaled local words |
| ---: | --- | ---: | --- |
| 0 | XSL0402 | −1 | `00000000 00000000 00000000 3f800000 b4200000 b33bbd2e b33bbd2e` |
| 15 | Muzzle | 0 | `b5d334d8 41900000 36460218 3f800000 34800000 00000000 00000000` |

Apply the roster scale `3dcccccd` to local XYZ once for simulation.
Let the standard aim controller rotate slot 15. The [stage measurements](../reference/fixtures/T428/S48-21265-stages.tsv)
distinguish the saved local after aiming from the scaled rest pose.
Compose the current body with 0 and then the aimed 15 using the V2
evaluator's operation order. Reject a different binding or hierarchy. Neither
rounding away small rotation components nor using the preceding body
reproduces the signed pose at creation. By reader-tail frame 21267 both
the previous and current samples predict the same read. That later
frame cannot distinguish which one supplied the beam. Keep the
independent geometry and every other local pose.

The previous generated controls yield world XYZ
(885.6907348632812, 37.580101013183594, 492.0062561035156).
The required read is (885.71142578125, 39.29999923706055,
492.0138244628906). Compare all seven signed components for each side.
Test each proper subset of changed slots against the read. Verify the
complete beam entry, then the uninstrumented recording through terminal
outcomes. Preserve later failures separately.

## Measured effect

[Three playbacks](../reference/fixtures/T428/trials.tsv) use the
same recording. Both installed sim-96 and sim-97 differ on 1,675
states, starting at 21,265, and 33 checks, starting at 21,300.
All six timed outcomes agree. Applying only the two locals on
sim-96 recovers all 22,940 states, 459 checks and six outcomes.
The [small beam probe](2026-12-29-aim-consumers.md) independently
tests this change on an active weapon. The isolated overlay
digest in the two comparisons is the same.
