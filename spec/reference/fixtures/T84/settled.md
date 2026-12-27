# T84 · Check the four ticks before any order

Both [Warp](perpendicular.md) and [creation heading](creation-heading.md)
failed exact heading equality from tick 5 to tick 8. Keep those failures.
A change in a floating-point heading alone gives no movement magnitude.
Test whether the heading is stable after the creation tick without
changing the field, script timing or any command. Use the plain
creation-heading readers as controls. Run only the observation script
again in a fresh profile on each of the four arms. Compare to the
corresponding plain files in full.

Retain the tick-5 non-spatial qualification, permanent rejection on
failure and all 56 original event samples. For the two eligible actors,
test a second interval covering ticks 6, 7, 8 and the start of 9.
Require the complete [idle checks](idle-protocol.md) on all four ticks.
Retain owner position and heading at 6 privately for equality tests only.
At 7 and 8 compare to that same value after confirming the idle checks
again. At the start of 9, before the move loop and every command, do
the same once more. Reject the first unequal component permanently.
Keep only a status, reason and tick for a rejection. Check the clock
and require the extra sample exactly once. Observe the dependent object
only on a full pass, at that pre-order instant. Keep all raw coordinates
private. Do not observe the URL0001 position, any active or moving
subject, or anything at an interpolated time.

Preserve the normal post-loop event at 9, including the order result
and subsequent command tracking. Verify the chronology of the gate
relative to every order, first movement, idle and completion, and
reject a duplicated, missing or displaced call. Require the exact same
activity and five ordinary files within each arm. If both arms of a
field qualify, check the actual perpendicular heading and placement,
then compare the two public gameplay outputs within the owner frame.
This checks stability over a different interval. It cannot convert a
failed tick-5 qualification into a pass or justify a change by itself.
