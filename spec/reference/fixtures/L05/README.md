# L05 · Vanilla replay controls

This is a private playback test, independent of LAN admission. Use the
unchanged vanilla installation and executable pinned in L03, a fresh
working directory, separate preferences and cache, no audio and the
program's own initialization. Do not install a map, mount a provider,
modify a recording, select a different version, suppress an error, grant
an exception or manipulate the version, content or integrity checks.
Do not join a service. Monitor the test process for external connections
as in L03. Stop the test on an unexpected connection. A momentary socket
sample cannot show absence of other communication.

1. Use the original T02 control recording for SCMP_012 produced by the
   pinned scfa-re server. The vanilla player already has a map by that ID.
   Verify the recording hash before and after use. Invoke the program's
   normal local replay mode. Record any explicit version verdict, scenario
   load, game start, progress through the end, mismatch or refusal. Do
   not infer a replay pass from the process exit code.
2. Use a completed new-client LAN recording from L04 with an independent
   map. Leave vanilla's installed set unchanged. A missing field and an
   earlier protocol rejection are separate outcomes. A common rejection
   does not establish whether a later stage would succeed.
3. Use normal local stock map startup and recording on SCMP_012 if the
   program supports it. Stop only the test child, record completeness
   and verify its own playback when possible. Feed a fresh recording to
   the unmodified pinned reader. Keep an unavailable scenario, rejected
   format, discrepancy, application error and timeout distinct.

For successful initialization require a positive native event and record
the last confirmed beat or game time. No inference of matching state from
time alone. A clean exit after a bounded request cannot prove a completed
game. A terminated or incomplete recording is useful only as a diagnostic.
The handoff contains hashes, functional version tokens and outcomes. Omit
raw recordings, installation paths, platform identifiers and logs.
