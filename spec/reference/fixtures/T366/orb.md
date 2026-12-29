# T366 · Laser target point at 18,901

The first residual entry on S33 is e 501000c0. UAL0401 slot 5
position agrees. Weapon 0 targets ordinal 0 of 0x400092, a UAB4301.
This target is Orb, slot 2 on root 0. Use the T253 control values at
scale 3d4ccccd. Change the root and Orb as one test and include the
other child, Pod, separately. Keep geometry unchanged. Preserve both
children's distinct rotations even though their local positions agree.
No new animation is needed for this model.

Test above the corrected UAL0401 actions, checking the first unequal
head orientation, all states at 18,901–18,910 and 18,929–18,945,
all 404 checks and terminal results. Recheck the declared ordinal
before treating the target as the cause.
