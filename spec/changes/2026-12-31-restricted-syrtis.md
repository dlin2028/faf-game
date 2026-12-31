# T588 · Limit both access checks for the isolated runner

Both T586 marker policies could request read access to the same
three installation paths in Program Files. Windows grants read
access there to both All Application Packages and All Restricted
Application Packages. The processes reported successful cleanup
and did not start the target. Keep both negative results.

Test a [restricted copy of the caller's primary token](https://learn.microsoft.com/en-us/windows/win32/secauthz/restricted-tokens).
Use only the new T586 profile SID as the restricting SID. Disable
unneeded privileges. Require the second access check on opens
for reading as well as writing. Retain the less privileged
AppContainer policy, zero capabilities, separate handle list,
fresh environment and read-only staged inputs. Use only the
[ordinary same-user restricted-token route](https://learn.microsoft.com/en-us/windows/win32/api/processthreadsapi/nf-processthreadsapi-createprocessasuserw)
with no elevation or additional privileges. Run only the trusted
native marker and the two pinned headless tools, without a window
or UI interaction. This tests dependency isolation and provides
no general sandbox for arbitrary code.

Check the restricted SID list on the suspended process before
resuming it. Fail closed on an unexpected token, missing proof,
missing negative control, process error or failed cleanup.
Compare the same 18 forbidden paths as T586. Keep expected
launch failures and identify the stage that blocks the test.
Never change permissions outside a fresh trial directory, grant
privileges, change security settings or copy system libraries
to satisfy an isolation test. If Windows cannot support this
combination here, record the limitation and keep the earlier
independent native match evidence separate.

## Distinguish a profile identifier failure from a host restriction

If Windows rejects the fresh profile as a restricting SID, isolate
the token creation call from the process launch. Compare the
current token restricted to the documented
[Restricted Code SID](https://learn.microsoft.com/en-us/windows/win32/secauthz/well-known-sids)
and to the current logon session SID. Use no other user, identity
or session. Keep all test tokens local. Do not create a process,
grant access, change a permission or impersonate a user in this
check. Record only errors and counts and close all token handles.

## Restrict the trial to the caller's own session

On this machine both ordinary controls created an additional
restriction. The application profile SID failed twice with
error 87. Use the caller's own logon SID for the second access
check, retaining the separate fresh profile grant and all T586
restrictions. Confirm the logon identifier from the primary token.
No other user, other logon, user group or public SID may receive
access. If necessary, on the same disposable inputs and work
only, allow the launching session the access already available
to the launching user. Remove the new grants even on preflight
failure. Do not grant to Restricted Code, Everyone, Users, All
Application Packages or All Restricted Application Packages.

Require the same one-element restriction on the suspended
marker and child. Confirm that both have the fresh profile and
no capabilities. Test only the 13 synthetic cases until the
identity and cleanup checks pass. Repeat all 18 outside handle
checks before launching an engine. Record a loader refusal as
an incomplete test with no game evidence.

## Test the standard restricted-code identity

If the logon-only marker fails during initialization, perform
one controlled comparison. Include Restricted Code beside the
current logon SID on the secondary check. This allows only
objects already accessible to the caller and explicitly
readable under that check, subject also to the application
profile. No new access rules for Restricted Code are permitted.
Require exactly these two restricting SIDs, in either order,
on the token copy and suspended child. Keep the same process
limits and outside checks. If the marker again exits before
it can report, stop this experiment. No installation or host
changes are part of this test.
