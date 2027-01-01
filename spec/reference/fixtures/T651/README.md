# T651 · Checking an installation across batches

Use [sim-125](../../../reproduction/sim-125.md) with the two unchanged
T639 batches `r125-253` and `r125-205`. Supply the prior sim-124
comparisons. Run the [paired suite](../../../../tools/differential/README.md)
twice in fresh directories, first using the usual options and then
adding `--grouped`. Use the same tools and recordings. Each invocation
must finish both batches before comparing their reports.

[Four cases](paired.tsv) matched between modes for replay identity,
manifest, script, outcomes, 1,128 live states and views, 26 checks
and 7,465 markers. For state, checks, views and entries take the rows
through the inclusive scripted limit, in order. For events and order
use the complete file. Hash UTF-8 bytes after normalizing line endings
to LF and removing trailing whitespace. The first two recordings
differ in extra views and entries after the limit. Keep those counts
outside the live hashes.

The ordinary run made four full installation checks in 28,816 ms.
The grouped run made two in 32,579 ms. These are elapsed times for
the entire command with other verification work in progress. They
establish no speed gain. The [tests](../../../../tests/differential-group.test.mjs)
also cover an intermediate write and failures before, during and after
playback.
