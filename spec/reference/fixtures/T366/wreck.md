# T366 · Reclaim timing on UAS0202

With groups 78 and 101 corrected, the next S33 difference is state
14,385. The same reclaim location and mass appear 67 beats later
on the candidate. The active unit is 0x400083. Only group 105 is
read for that model in the prefix. Check the same vessel in T371
for group 107 separately.

Use the T363 signed recipe for each of the 15 measured local tracks.
Verify the existing group clock, scale bits 3d8f5c29, selectors, rest
and all 15 slot numbers. Preserve existing track order and append new
bindings by numeric slot. Compare a root-only intervention and a full
one. Preserve the model and existing unrelated controllers. Verify the
actual release, wreck timing, next unequal state, checks, end and
timed outcomes in S33. Do not impose the observed delay in code.
