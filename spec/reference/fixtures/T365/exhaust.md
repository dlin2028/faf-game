# T365 · S53 aircraft at 17,099

After the target correction the first S53 difference moves to 17,099.
The affected URA0304 is 0x16e. Its slot 7, Right_Exhaust, follows the
root without an action. The reference Y is 29.862998962402344. With
the earlier corrections it is 30.231035232543945. Surface Y is 30.
The observed random cursors are 562 and 563. Check this branch before
treating the four unequal entries as independent faults.

Use the 13-slot model at scale bits 3e4ccccd. Verify the slot, parent,
existing generated words and the T253 rest. Use signed local XYZ WXYZ
3f666668 3fccd033 c0228f5c 34800002 b45110b0 3f800000 345110b0.
Regenerate the compound pose and inverse bind under parent 0. Keep
the generated surface and other rests unchanged for the isolated
test. Compare the whole measured exhaust set separately. Check the
ordinary S53 read, first inequality, terminal results and counters.
Do not adjust the random generator or the observed position directly.
