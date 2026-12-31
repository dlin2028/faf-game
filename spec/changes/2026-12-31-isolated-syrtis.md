# T586 · Isolate a local headless match and native playback

Use one complete T581 game on Syrtis Plateau as the positive
control. Keep the same independent origin, operating system,
scfa-re build, case, seed, ordinary orders, player assignments
and checks. Check the exact bytes of the temporary installation,
reader, writer, recording and all maps. Do not modify the
canonical kits, logged-in profiles or the ordinary peer.

## Process and input boundary

An independently verified install on a machine that also has the
original game leaves an access question. Test a separate process
with an empty profile and a fresh output directory. Use a Windows
[AppContainer](https://learn.microsoft.com/en-us/windows/win32/secauthz/implementing-an-appcontainer)
as a local test boundary. Give it no network, account or personal
file capabilities. Never elevate, grant access to a user group,
change global policy or write a rule to an existing installation.
Confine access grants to the disposable files for a single run.
Only the package, pinned runner and explicit launch inputs should
be readable from the test workspace. Permit ordinary system
libraries and per-process output and temporary files. List
exceptions and residual OS allowances.

Check token isolation, empty capabilities, absence of inherited
nonessential handles, actual process status, stdout and stderr,
and any unexpected paths. Before playing, test the same isolation
settings with an independent positive and negative control. Read
a known marker from a granted input, write in the new output,
reject writing to the input, and reject a known-readable sibling
marker outside the granted data. Confirm denied access to the
original installation and fallback paths without reading any
game file or private profile content. Directory metadata alone
cannot exclude every read. Preserve an explicit failure if any
control is allowed or cannot be tested. Keep actual access traces
separate from permission tests and measured engine requests.

If Windows requires a per-app profile, use a unique random name
for this trial only. Reject an existing name on collision. Close
all handles and [remove only the profile created for this run](https://learn.microsoft.com/en-us/windows/win32/api/userenv/nf-userenv-deleteappcontainerprofile)
on success and failure. Record cleanup status. Do not assume a
sandbox is working from a launch request alone.

## Results

First test only synthetic markers. Then stage the T581 launch
inputs in a separate directory. Run the pinned writer and a
fresh reader with no earlier cache and no permitted external
downloads. Check every measured state, scheduled and stored
digest, authority, command, result and terminal beat, writer
and reader diagnostics and native identity before and after.
Keep mounts and the ordered registry in evidence. Require an
independent playback on the same field. A move, a valid manifest,
or a denied synthetic read alone cannot pass this test. Record
which original paths, fallback mechanisms and runtime reads
remain unverified. The experiment tests local file independence.
Ordinary service admission and live desktop play are separate.

## T586 runner contract

Use a dedicated disposable run directory. Create its input and work
directories fresh. Put copies of the complete package in input/kit,
the three pinned tools in input/tools and one match request or
replay in input. Give a fresh profile for each role read and
execute access to the disposable input and modify access to work.
Keep logs of the parent and process receipts outside those two
directories. Keep a known-readable control outside both. Reject
reparse points and shared files in the disposable tree. The driver
must verify file digests before and after the launch.

Pass the launch file as JSON containing cwd, exe, env, args and
timeoutSeconds following the [existing writer and reader](../../tools/headless-match.mjs).
Only run a pinned server or reader, without a command shell.
Use the explicit environment and the generated Windows per-package
local and temporary directory names. Preserve the requested and
effective values as separate evidence. Verify the suspended token's
AppContainer SID and empty capabilities. Use an explicit standard
handle list and a separate inherited-handle negative control.
Exercise the same profile with a synthetic marker before allowing
either engine role. Compare the exit status with the marker result.
Capture stdout and stderr as files outside the child tree. Verify
profile cleanup and hard failure on malformed inputs, denied
controls that unexpectedly succeed, timeouts and pre-resume errors.

Probe selected outside file or directory permissions only by
requesting an open with read or list access, then immediately
closing any handle. Never read or enumerate outside contents.
Distinguish a missing path from a denied path and a negative
control from a complete proof. Do not run the game if a required
negative control fails. Never alter an external permission to
make the test succeed.

## Restrict inherited package access

The first synthetic control on this Windows installation could
open all three original installation targets. It stopped before
launching the target. Use the
[less privileged AppContainer setting](https://learn.microsoft.com/en-us/windows/win32/secauthz/implementing-an-appcontainer)
for both the marker and the engine process. Set the
[Windows application packages policy](https://github.com/microsoft/win32metadata/blob/main/generation/WinSDK/RecompiledIdlHeaders/um/WinBase.h#L3728-L3731)
at process creation to opt out of All Application Packages.
Use a four-byte flag of 1 with input attribute 0x2000F. Add
no capability. Reject a failed setting or an allowed open.

Test the same 18 outside locations with both versions of the
marker. Include the original root, its data directory and one
nonempty archive, FAF executable and packages, local preferences,
roaming profile, personal maps and mods, development trees,
prior installed inputs, tool and recording. Preserve each open
result and verify the three baseline permissions that motivated
this change. Keep personal paths out of public evidence. Register
these as individual handle tests under the measured identity.
A process is eligible only after all required opens are denied.
Use match.lua for the server to retain the existing writer path
extension. Keep the native reader on match.scfareplay.
