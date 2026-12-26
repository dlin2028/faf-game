# T41 · Follow-on requests in the A02 overlay

The sim-16 overlay for [T35 A02](../T35/README.md) reported two failed
`Turret_Muzzle_Right` lookups after the earlier recoil warning disappeared.
The warning alone cannot establish the unit, caller, slot or cause.

## Historical test

Use only the retained A02 run with the four T35 groups for A02, A06,
A09 and A10. Pin the existing overlay profile, base and donor manifests,
and original A02 recording. Preserve the generated field, mount order,
profile, focus of -1 and original check schedule. Do not rebuild the
overlay or change content, rules, program files or the recording.

Run the established T16 plain reader and observer separately with that
profile and recording. Compare the generated overlay's existing reader,
the new plain reader and the observer on every state, scheduled check,
registry entry, terminal outcome and warning category. Confirm the
winning model path by a positive read. Retain the first and total
differences against the original sim-11 recording and its readers
separately. Keep missing and differing verification commands, unused
tails, failed exits and missing game ends visible.

Attribute each actual failure to a single loaded model and the same T06
actor. Require agreement with any reported unit. Keep caller, argument,
rule, exact selector and result. Do not derive another selector, a slot
or a second actor from similar spellings or nearby values.

## Isolated check

Use the [T32 procedure](../T32/README.md) on each confirmed, previously
unmeasured pair. Use the same T06 recording and field for the reference
and the failing provider. Run ordinary and observed controls separately.
Each observer calls `IsValidBone` once at registration for the identified
actor and requested selector. Check its native result against the
logged validity, positive model read and prior slot constraints. Compare
each observer to its ordinary reader through beat 60, then compare
providers separately. Report confirmed misses and inconclusive tests.
Assign a slot only on a verified reference hit.

Use one process at a time. Keep all private files, asset data, implementation
text, raw traces and recordings out of the handoff. A later provider change
requires a new callback test on the unedited recording and a fresh match.
