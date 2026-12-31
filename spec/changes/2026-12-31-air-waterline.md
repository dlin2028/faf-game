# T509 · Waterline decisions of XEA0002 and DAA0206

Use the [T507](2026-12-31-air-losses.md) screened cases and the
sim-107 Historical installation. Four XEA0002 recordings first
disagree at completed state 19. The DAA0206 one-scout pair first
disagrees at 31. Each has nine unequal native checks starting at
50. Both zero-scout DAA0206 recordings agree on live state. Keep
that pair as a control.

## Local transforms

Use the actor key and numeric slot in the [V2 local measurements](../v2/attachments/controls.tsv).
Require the [roster](../v2/attachments/roster.tsv) model, scale bits,
slot count and measured parent. Decode signed binary32 words for
unscaled XYZ followed by WXYZ. Preserve generated joint names
and index order. Compose world rest through the new parent using
the existing frame operation and update the inverse bind. Recompute
descendant binds through any changed parent. Do not change independent
surfaces, clocks or unrelated controls.

* XEA0002 uses scale `3d4ccccd`. First test just Lug2, moving
  its parent from slot 0 to 1 with local words
  `40f95810 bf820faf 3ea36f40 3f3504f3 b9ef9eef 39ef4465 bf3504ee`.
  The reference samples at script ticks 18 and 16 are below
  surface 12. The earlier measured differences at 11 on slots
  4 and 6 need independent checks. Then use all paths from reads
  of slots 2, 4, 5, 6, 10 and 16. Slots 10 and 16 require parents
  2 and 4. Preserve ancestors that already agree.
* DAA0206 uses scale `3e19999a`. Act on Lug1 under 0 and the
  numeric children 2 and 3 under 1. Keep names Exhaust_Right
  and Exhaust_Left. Test slot 1 alone before adding the children.

Check each model separately using temporary generated assets against
the four unchanged recordings. Record the first remaining unequal
read, first live difference, scheduled checks, actual ordered
helper draws, impacts and removal. Require zero live regressions
and no observer effect through 450. The 0-scout DAA0206 case
can expose point differences even when it stays synchronized.
Require the complete measured paths to restore the ordered reads.
Reject a wrong scale, missing parent, unsigned rotation, reordered
selector, unapproved partial layout or changed version. Keep
diagnostic partial layouts out of the released encoders.

## XSA0402

Extend the same check to the zero-scout XSA0402 pair, which first
differs at state 39 and check 50. Preserve the one-scout control.
Require scale `3d4ccccd`. Slot 1 (Lug1) remains under 0 with
local words `429d46de 414ab636 c235d59b 3f800000 00000000 00000000 00000000`.
The observer reads this slot at script ticks 11 and 38. Slot 11
(Exhaust01), read at tick 17, moves from 0 to 1 with local words
`bf1f9a00 40fea0b4 3ed10a80 3f3504e4 3f350502 b4776548 b4f7651d`.
Check the slot 1 change in isolation, then the complete pair.
