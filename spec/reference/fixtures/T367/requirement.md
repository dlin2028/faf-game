# T367 · URA0401 firing after takeoff

The T360 S10 reference reads group 198 and holds the takeoff action at
phase 120. The installed sim-92 provider lacks that action. At state
12755 the two bodies agree and the four unequal entries are projectile
births from entity 0x1000d9. Both random cursors are 111.

Generate the missing action at the measured path with 121 frames and
four seconds duration. Preserve the generated model and its existing
actions. For the first experiment bind the nine signed T367 channels
from birth-inputs and birth-values in numeric order. Use the T363
binary32 XYZ WXYZ action recipe. Reject a different parent, rest,
selector, count or signed digest on either chain. The two routes are
0 → 8 → 20 → 34/35 and 0 → 12 → 24 → 39/40. Include the held root even
when a child looks static. Keep aiming and projectile creation in
engine control.

Check that the reader actually loads the action and compare the first
four births, ordered entries, full states, scheduled checks, terminal
beat and results. Test the 21 measured weapon channels separately
when expanding to the other weapon routes. Slots 1–6 and 13–18 have
different model rests or parents and are outside these experiments.
An observed read alone cannot verify the other routes.
