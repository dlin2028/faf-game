# T651 · Verify an installed replay group once at each boundary

The installed suite compares many small sets of scenarios on one
provider. A T639 plan has 256 batches but only one candidate manifest.
Allow the differential rerun command to treat all batches in a single
explicit invocation as one combined installation check. Keep the
ordinary per-batch command unchanged.

## When to combine

Require an explicit `--grouped` option for a fresh rerun plan. The
entire group must use the same installation, manifest digest, binary
directory and tool pins. Keep overlays, fault diagnostics, candidate
edits and individual manual probes outside this mode. Inputs must
remain immutable for the interval. Keep the separate recording roots,
ordered scenario lists, commands, match settings, output directories,
engine process per recording and results per batch.

Before starting a game, validate the plan, confirm all existing
reference comparisons and fully verify the candidate. Include the
package contents and generated files. During the run each recording
keeps the regular checks for tools, commands, script, replay identity,
reference inputs and accessed paths. Monitor the installation for
writes and abort on a change or a watcher error. Check the complete
installation again before issuing any verified batch receipt. Do not
reuse an installation verdict across invocations.

## Failure and equivalence

An exception in any constituent run, an installation change or an
incomplete final check invalidates the group. Leave the failures
available for diagnosis. Publish no verified receipt on a failed
verification. Check a transient write, an invalid initial install,
a failed close check, a failed playback and a successful control.

On a pair of existing recording batches compare the grouped run to the
ordinary run. Require the same recording identities, through-limit
state and check hashes, order, scripted events and outcomes. Keep
shutdown differences visible. Record the elapsed time and count the
full installation checks. Use the grouped option only where the input
set meets these conditions.
