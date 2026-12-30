# T459 · Fresh game on a relocated local package

[The local installer](2026-12-30-play-profile.md) offers a runnable
package. Its launcher files and manifest differ from a historical
installation with the same edition name. Select those files through
the ordinary production verifier before creating native game data.

Add `--local-launcher` as a trailing switch to `tools/trial.mjs`.
It accepts no value, occurs at most once and can be placed in any order
with the other trailing options. Expose the equivalent boolean
`localLauncher` on `runPlan`. With the option omitted, preserve the
historical package selection and edition default. Do not guess the
recipe from a candidate manifest or modify an existing directory.
Reject mixed, stale or damaged files before starting either process.
Continue to require new output paths and pin both tools and files.

Set independent HOME and USERPROFILE paths inside each private
writer and reader directory. Exclude inherited home drive, home path,
vault, cache and runtime-specific variables irrespective of case.
Keep the existing isolated temporary and application data paths.
This tests the declared environment. It does not establish isolation
from Windows known folders, the registry or every external resource.

Run the pinned native server on the installed independent Relay Plain
with the existing unmodified match plan, seed 4165 and two AI seats.
Use the bounded timeout and retain orders, terminal state, each
army result, manifest and engine identities and the untouched native recording.
Compare writer with playback through the result using existing rules.
Keep errors and tail or stored-report differences. Run the same bytes
on the second relocated installation. Compare against the other build
separately. The historical L41 file remains a separate test.
Reject an altered assignment, changed recording or missing source
report. This is a local AI trial with external test tools. It cannot
establish ordinary online operation, unmodified opponent behavior or
desktop shutdown.

## Local edition exchange

For the reciprocal check use the relocated [local launcher packages](2026-12-30-play-profile.md)
from [sim-99](../reproduction/sim-99.md) and [sim-100](../reproduction/sim-100.md).
Use one default-timing writer per edition. Verify both complete
installations against the independent recipes and the listed
local manifest identities. Verify the writer, reader and Lua bridge
against the existing pinned tool list. Require the original Relay
Plain plan, default launch flags, isolated profiles and a successful
same-build trial with outcome collection enabled. Reject every other
edition pair, missing observation or changed byte. Preserve the earlier
sim-24 transfer checks for their original pair.

Keep each recording at the writer's path. Start a fresh reader with
the other installation's initialization file, trace file accesses,
observe registrations and capture the sync and lane streams. Preserve
the identity of both manifests. Only the manifest may change between
writer and reader assignments. Require exact live states, scheduled
checks, report coverage, terminal beat and each timed result under
the existing strict trial rules. Verify the unchanged match and replay
on both sides of playback. Compare reader shutdown separately. Pin
new outputs to fresh directories outside both installations and the
saved trial tree. Keep all private inputs, logs and profiles local.

A native AI run has no human order stream. This comparison tests
compatibility between these two independent-data editions under the
same engine. It leaves the ordinary service, opponent and replay
exchange criteria open.
