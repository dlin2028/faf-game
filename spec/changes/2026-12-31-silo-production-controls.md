# T560 · Silo production controls

Follow [T559](2026-12-31-strategic-production.md). Sim-114 and the
integrated reference agree on the ordinary recordings and all
scheduled digests. In the experimental probe the first difference
is the X coordinate requested while creating the slider for entity 1,
slot 4, at script tick 5. The reference point is (112.03510284423828,
11.028985023498535,48). Sim-114 returns (112,17.126399993896484,48).

Use the four XSB2401 local controls in
[the measured table](../v2/attachments/controls.tsv). Keep their
existing numeric IDs 1 through 4, parent 0 and selectors N01, N02,
N03 and Nuke in that order. Decode each of the seven hexadecimal
words as one IEEE 754 binary32 value in XYZ and WXYZ order. XYZ is in
unscaled local model units. Store the local rotation without
normalization. Generate the dependent inverse bind matrices using
the same root and the standard frame composition. The engine
applies the existing scale 3d6978d5 and slider. Never pre-offset a
rest translation by build progress. Keep all other points, including
the root and Attachpoint 5, every clip and the independent surface.

Reject a missing point, parent or selector conflict, wrong scale,
nonfinite value or changed path outside the one model. Compare
a diagnostic layer on the pinned sim-114 kit with the identical
four T559 recordings, scripts and caps. Require zero different
attachment samples, including held and moving positions, and
compare the entire event stream. Keep the two ordinary arms
unchanged. Perturb one coordinate in the check to verify that
a point error remains visible with an equal gameplay digest.
Keep observations at the fixed caps separate from later shutdown.
A gain in sampled poses does not establish a recovered desync.
