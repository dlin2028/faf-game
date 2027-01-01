# T698 · Verify a group of Neroxis replay reads

Apply the [T651 installation check](2027-01-01-grouped-verification.md)
to the [paired writer panel](2027-01-01-seven-fields-129.md). A pass
over 30 tapes using the ordinary reader scans the entire installation
60 times. In grouped mode require two full scans per installation.
Keep the existing single-recording command and its checks.

## Inputs

Take one explicit installation, one output directory and at least two
distinct admitted replay files in reader order. Group only ordinary
reads of a single pinned installation. Resolve each recording to
its previously accepted writer, case, header and settings. Reject
unknown inputs or duplicate recordings, including different paths
to the same bytes. Give each case a separate directory named by
case and writer. Keep fresh reads separate from review of existing
captures. Do not reuse a verdict across invocations.

## Ordering

1. Pin the manifest and each recording. Check the selected reader
   and expected executable. Start the recursive installation watcher
   before the first full check. Keep it running until the final
   verification and pending notifications have drained.
2. Use a single verified tool directory. Read the tapes serially.
   Preserve every case's checks of the manifest, executable, replay,
   field, initialization, game commands, accesses, warnings, scheduled
   reports, results and live states. Leave the native engine, protocol
   and game options unchanged. A fresh read still starts an independent
   game process and uses a new profile. A review must only read existing
   results.
3. Confirm replay pins before admission. Validate the complete
   installation again. The first error, changed pin or watcher event
   invalidates the group. Emit results in input order only after a
   successful final check. Earlier captures from a failed attempt are
   ineligible for grouped coverage.

## Falsification

Compare grouped and individual review of the same admitted recordings.
Require identical receipts, including state and file hashes. Test both
orders. A changed or duplicated replay must fail. Test a notification
for a write followed by restoration, a failed final scan and a fault
in a later member. No partial group may pass. Separately count the
full installation scans. The test concerns the reader and supplies
no new evidence of lobby transport.
