# Separate recording gaps from differences during playback

In [T23](../reference/fixtures/T23/trials.tsv), case 004 has a
verification command after its live interval and case 006 omits the
last scheduled report. A fresh sim-8 game on Ember Terraces has the
second failure again, at another time. In each case the reader and
server still produced the same complete live sequence of states and
scheduled checks. Retain the strict pass rule in `tools/evidence.mjs`.

Add a separate diagnostic pass to the native trial runner after input,
read, registry and recording checks. Leave the original bytes intact.
Only a successful existing verdict establishes a passing test.

* Accept complete live and reader state and digest text, beat count and
  the decoded reports. Require the existing beat numbering, width,
  case normalization and no missing lines. The headless reader for this
  profile emits exactly two more states than the live interval. Record
  any resulting extra check separately and exclude both terminal states
  from the timed comparison.
* Count different states and scheduled checks and report the earliest
  differing beat of each. Use null for no such beat. Index the reports
  independently, preserving occurrence order. List missing scheduled
  beats, unexpected beats, duplicates, out-of-order arrivals, unequal
  digest values, invalid sources and invalid Advance timing. Report
  how many expected beats were covered by exactly one correct command.
  An absent or extra report must not shift later comparisons.
* Store the per-run data next to the trial result, including the
  recording and provider hashes. Keep warnings for both server and
  reader even in a run that fails strict validation. Distinguish missing
  mesh and selector warnings, checksum failures, AI script exceptions,
  ordinary warnings and discarded objects. Count a line once. Preserve
  the hard failure on a native error, fatal or exception.
* Verify using a deliberately changed beat, a duplicate followed by a
  missing beat, an out-of-window report, bad Advance timing and source,
  a malformed trace and a clean run. Check the retained T23 cases.
  Do not publish private recordings, logs, file paths or matcher internals
  in summaries of comparisons.
