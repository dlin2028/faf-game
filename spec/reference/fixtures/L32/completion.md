# L32 · Bind the preparation log to process exit

The first reference desktop reached both results and exited normally.
The first capture rule required a path statistics line seen after the
interrupted attempt. The separately saved helper snapshot included
both end events but lacked that line. It had 2,456 texture messages
in the same order as the interrupted candidate. Preserve the failure.
Neither snapshot qualifies for the [paired test](method.md).

## Independent completion criterion

Change only the evidence collector for the two new runs. A gameplay
event should identify the end of play, while the observed helper's
exit identifies the end of log production. Presence or absence of a
path statistics line is itself an observation. Never use it to fill
missing events. Apply these conditions prospectively to the fresh
reference, then to the fresh candidate.

1. Keep the helper's process handle from the live observation of
   its identity. Verify the executable, direct parent, requested
   input, isolated folder and absence of any second helper. Require
   exit on that handle while the parent remains open.
2. Require a single preparation directory named for the parent.
   Read the helper log twice in shared mode after helper exit. The
   length and bytes must agree. Preserve a private copy and require
   removal of the transient contents by normal client shutdown.
3. Require all six result and end events, including exactly two
   GameEnded events, in the control order. Match both parent and
   helper with the existing primary observation. No missing end
   marker, incomplete file or interrupted exit is admissible.
4. Keep every earlier test for warnings, inputs, access and event
   ordering. A shared failure still counts in the helper. Do not
   transfer an observation from a rejected attempt to a new one.
   Stop on missing evidence. No new user-facing change follows.
