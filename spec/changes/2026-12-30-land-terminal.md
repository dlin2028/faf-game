# T475 · XSC1301 held death origin

After [T473](2026-12-30-land-roots.md) and
[T474](2026-12-30-land-actions.md), 19 point differences remain
in the 173-actor window. All belong to XSC1301 in group zero.
At script tick 68 its death animation moves the sampled root
away from 104,16,124. The reference keeps it at that position,
with world forward −8.7422762362621143e−8, 2.9802322387695312e−7, 1.

Use the same model as T473. ADeath1 group 400 is positively
loaded on both reference arms. Its parentless slot zero, named
XSC1301, has scale 3d4ccccd and XYZ zero, WXYZ 3f800000 b4200000
b33bbd2e b33bbd2e. Supply those values on all 46 root samples
of the existing action, duration 3fc00000. Check the signed
channel and rest independently. Slot 1 is a child and cannot
move this parent. Keep its separate measurements outside the
root intervention. Mask behavior remains unmeasured.

Verify both recordings of group zero. Test through the hold
at ticks 82–86 as well as the first active sample at tick 68.
Require preservation of every live state and recovery of all
19 root samples. Retain the first trial, time of the first
difference, and reader tail counts.
