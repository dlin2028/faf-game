# T754 · Play both two-seat recordings on the installed x86 desktop

Test a new combination on precisely the [T688](../reference/fixtures/T688/README.md)
local peer. The [T746](2027-01-01-two-issuing-seats.md) x64 pair stored
five fixes explicitly. M51 and m52 finished without diagnostic logging.
Test whether the installed 32-bit FAF 3840 desktop can read the untouched
Player recordings of those games. Use m51 host and m52 guest in that
order. The desktop had no role in either live match. This measures local
replay consumption only.

## Inputs and limits

1. Revalidate both native pairs and their terminal beats with the
   two-seat launch profile. Check length, hash, ordered sources, field,
   fixes, player role and command identity. Compare each input before
   and after playback. Do not convert recordings or change settings.
2. Reuse the [T688 preflight](2027-01-01-local-orders.md) and T530
   playback safeguards, including known installed x86 identity, runtime
   inputs, private map root, mount order, transient setting checks and
   isolated writable paths. Use fresh destinations. Restrict control
   to the launched process. No network endpoint, launcher, update,
   public service, account, global input or edits to an existing
   installation. Keep every aborted attempt with its exact stage.
3. Observe version and selected fixes when exposed. Check for a normal
   replay load, results for both armies at the independently established
   beats where observable, score receipt, end events, completion and
   ordinary exit. Separate explicit desync and rejected replay from
   missing observations. Record which comparison fields the desktop
   exposes. Do not derive observed x86 simulation states from the x64
   readers. If a trial fails repeat one known working T688 file with a
   fresh destination as a control. Report any common fault separately.

Record the actual reader, writer, input identities, peer procedure,
observable fields, first differences and missing comparisons. Reject
a swapped writer, wrong map, missing end, different recording after
playback or a forced exit. These local playbacks cannot establish S3
or S5.
