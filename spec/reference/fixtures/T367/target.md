# T367 · URA0401 as a target

The 21 firing paths move the first S10 difference to 12777.
URB2204 weapon 0 originates at slot 6. It targets entity 0x1000d9
with target ordinal 1. The ordered targets are slots 0, 30, 31, 32,
27, 26 and 25. Slot 30 and the five other nonroot targets have a
different rest on sim-92. Each follows the held root without a group
198 track. Check the ordering at both previous and current tick.

Use targets.tsv in binary32 local XYZ WXYZ at scale bits 3e4ccccd.
Check existing numeric slot, selector, parent and old local values.
Replace the local frame, update the composed frame and inverse bind
in slot order and leave the surface and other local frames unchanged.
Test the ordinal 1 branch alone and the six-point change, each above
the identical 21-channel action. Compare the ordered births, states,
reports, terminal tick and results on ordinary S10. If both fail at
the same state, keep this measurement separate from the cause and
check the target in use during the last aiming update.
