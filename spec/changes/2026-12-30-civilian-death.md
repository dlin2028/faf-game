# T472 · XRC2201 death origin

In [land group 12](2026-12-30-uncovered-land.md) both sim-102
runs first diverge at completed tick 91, ordered entity 10000060.
Each has 56 unequal states, one failed scheduled check and 660
unequal ordered rows. Actor eight XRC2201 receives lethal damage
on script tick 71. Position reads on its named root number five
on 71, four on 91 and one on 103. All ten should produce world
XYZ 43380000 41800000 42f80000. Sim-102 reports a displaced
origin at 91, approximately 184.01869,15.970397,123.99186.

Group 330 is an actual loaded action on this path. The parentless
XRC2201 slot 0 has scale 3d4ccccd and local rest XYZ zero with
WXYZ 3f7fffff 33800000 00000000 00000000. All 116 input samples
of ADeath1 on that slot have those same seven values. Preserve
the action's existing duration and binding. The SHA-256 of the
ordered little-endian binary32 samples is
484f19eb64bddcd8a34125662934b675296517e50e1ea18e71deff5acc3e0e78.
Use the V2 controls table and screened T469 dynamic inputs to
check the rest and channel independently. Do not substitute an
identity rotation or omit the channel. The animator's binary32
delta has W 3f7ffffe. Composed local W and X are 3f7ffffd and
337ffffe. Check the observed fractional phases 42700002 at 91
and 42bffffc at 103. The initial reads at 71 precede application.

Test the action alone with the installed model, then restore the
model's rest rotation as well. Keep the independent geometry,
ten slots, target selectors and existing child offsets. Require
exact origin reads, static and moving root observations, ordinary
and observer replays through the live interval, and unchanged
other consumers. Report markers and reader tails separately.
Use the earliest failing event to distinguish state recovery from
the additional requirements for point and orientation parity.
