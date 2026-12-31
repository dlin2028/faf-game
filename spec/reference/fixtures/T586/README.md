# T586 and T588 · Standalone access preflight

**Result remains open.** The relocated kit passed the
[T580 inventory](../T580/README.md). This host did not meet
the [isolation conditions](../../../changes/2026-12-31-isolated-syrtis.md)
for further execution. No server or reader was started in any
of these isolation attempts.

The [marker records](preflight.tsv) retain the exit word in hex.
[Outside opens](outside.tsv) use 0 for a successful request for a
read handle, 5 for access denied and a dash for an unobserved test.
The marker requested handles only. It neither enumerated the retail
directories nor read archive contents. Host paths and user and
process identities stay private.

Both the standard application container and the native marker in
the less privileged container could open the retail root, its data
directory and the units archive. Both denied the remaining 15
locations. The retail permissions on this host include read access
for both package groups. These results cannot establish isolation.
The managed marker in the less privileged container exited with
`80131702` before returning an access report.

## Restricted token attempts

The [follow-up](../../../changes/2026-12-31-restricted-syrtis.md)
tested a second access check. Two attempts using the new profile
as the restricting identity failed with Win32 error 87. The
rejected parameter is unknown. With only the current logon
restriction the marker exited with `c0000022`. This last result
comes from the reviewer's report without a retained marker
receipt. With two restrictions the suspended token passed its
identity check and the marker exited with `c0000142`. Neither
exit establishes access denial for an individual outside path.

The attempts removed the disposable profiles and temporary grants.
They left the existing installations and their permissions alone.
A successful inventory or a successful launch with a private profile
does not establish operation without access to the original files.
