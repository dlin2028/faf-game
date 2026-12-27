# Changing the heading of one launcher

Use a separate variant of the authored final4 creation field for
calibration. Keep the reader, recording, unit list, spawn order and
move loop the same. Insert a thread after the last unit is created.
It looks up the observed XSB2301 by its identifier in the list and
moves only this launcher, using the ordinary script `Warp` call.
Keep a stationary control. Do not change the beam or its enabled flag.

Start at tick 5. Use the existing dry section of the field, outside
the occupied rows. For a trial at (x, y, z) and heading h degrees
pass (0, sin(hπ/360), 0, cos(hπ/360)) as the XYZW quaternion.
Test 0, 90, 180, −90, 45, −45, 30 and 112 degrees in order. Hold
each pose for seven ticks. Record the launcher and its own beam six
ticks after each change, plus the launcher scale from
`GetBlueprint().Display.UniformScale`. Verify the owner, actual
heading, beam state and position. Use cardinal headings for design
and reserve oblique samples for validation. Keep a control without
the logger for each changed script. Discard any observation that
changes the corresponding states, views, checks, entries or load order.

This deliberately changes gameplay. The stored reports still describe
the unchanged script. A mismatch with their second report is expected.
Use separate reference and authored computations on this new script
and report any differences, including the first differing entity.
Never count these variants as a passing replay. Use the unchanged
recording **and** original test field for the acceptance comparison.
