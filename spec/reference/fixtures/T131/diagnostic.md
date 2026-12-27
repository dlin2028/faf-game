# T131. Retain the native process log outside map and tool inputs

The first U-00 server exited zero with 234 live states and five
checks. Both files matched the original T128 server. Before
checking the rest of the receipt, the harness rejected an extra
671-byte `scfa_diag.log` in its private directory for the three
copied tools. The diagnostic file is a native process output.
Keep this attempt as a failed admission on plan
`fbc0752ee648613878b79cde90134931e7834271bf8f8be990e3fce13ca6ae5b`.
The first three readers and all ten later cases were never started.
No deposit observation or prediction can be credited to it.

| First attempt | SHA-256 |
| --- | --- |
| Diagnostic | `857f45dba25db1c7f018c44793972e8dccf05f34bb1d30f9f20e40c1587d975b` |
| Recording | `779c7d9a51f9b84c1f98bc0c4d615490bfd8030f0ecfa3a75980b89b1a48e9e0` |
| States | `7e0bba82b8c80b0c327cdc13f7a892f46e84ac28768eb0f3217ac5e7dfd61282` |
| Checks | `17208c1baf374f925e4f1a471098e78403c5285b71f2976ebb422ac1b674c191` |

## Second plan

Repeat the [whole method](method.md) on a new seal in fresh directories.
Keep the scripts, ordering, field hashes, checks and predictions fixed.
Require the private tool directory to contain only the three verified
read-only inputs at the first launch. Permit precisely the one
additional regular file `scfa_diag.log` after a process. Require
the same canonical parent, exact spelling, one link and a regular
file. Copy each observed diagnostic into that role's private evidence
after exit and before any next launch. Verify length and digest on
retention. Report an absent diagnostic. Refuse any other addition,
alias or change to a verified input. Keep the installed tree and
the separate map files under the original checks. Never use the
diagnostic to substitute for a game log, a control or an observation.
