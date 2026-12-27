# T126. Does a location fault reach live play on Ferryman Steps?

In [T118](../T118/method.md) group 04, `start-A25-6-54` matched all
84 states and both checks. The server logged two warnings about
a missing build location or order during ACU initialization. Its reader
logged four and a Lua arithmetic fault in `GetBuildLocation` at
`aiutilities.lua` line 3526. The reader also published states 84–96.
The log alone does not time the fault. Check whether a longer live run
reaches it, then test the effect of individual options. Do not change
the AI code, provider, map or ordinary tools.

## Reproduce the control

Use the pinned production sim-34 installation and T118 launch, setup,
diagnostics and recording rules. Use group 04 row 409, counting from
one. Verify these SHA-256 identities on the closed control.

| Input | SHA-256 |
| --- | --- |
| Match | `3a67232e4abab26e413953f5979c8afaa245eec27b051f2be8cc97ae522d3efb` |
| Recording | `150ed91315d0d293d57b446d1e0520045bd330ecdc73a4e8716363ce70c0803f` |
| Live states | `2765cf53c4d818f689b3546ecd28f12a69a7e40622f2c995a6bb747a708b45e9` |
| Reader states | `0465310765370d91acb5117ebde42e310917d68876efd6889b44e848bd2eed85` |

Run separately in new directories. Use seed 9821, speed 10, default
lead and focus −1. Keep the six AI seats and every typed choice from
the sealed row. Keep the [T66 header rejection](../T66/header.md)
where applicable. Use independent app data, cache and vault paths,
and verify launch arguments, tool files, match, provider ledger and
recording. Preserve the command bytes, including all reports.

1. Reopen the same recording twice with ordinary readers. Require the
   entire reader history, registry, AI selections, warning sequence and
   fault signature to reproduce. Exclude only physical roots from the
   warning comparison. Verify all providers. An extra state after 83
   remains outside the earlier live game.
2. Run the same match once at cap 83, then twice at cap 133.
   Predict no fault on the short server and at least one target fault
   on both longer servers and their readers. Require the short prefix
   and all common extended states and checks to agree. Compare the 13
   additional states in the old reader with the new servers separately.
   Record shutdown differences and delivery positions. No
   observed fault on a server means no evidence for a live fault there.
3. Require the two longer servers to agree on the count of target faults,
   the ordered warning types and the archetypes. Preserve every
   recording discrepancy. If the fault does not recur on both longer
   servers, or the controls fail, stop before the option comparisons.

## Challenge the multiplier explanation

Use 133 as the cap throughout this stage. Keep the six army assignments
unchanged. Use [T01 key order and typed defaults](../T01/settings.json).
Each arm has one server and one reader. D uses every default. For each
key whose request differs from its default, run the observed setup with
only that key reset. Then use D with only that key set to its observed
value. Never send a redundant second copy of an identical request.
Complete all single-key tests even if the prediction fails.

The original `BuildMult` is the string `"5.4"`. Predict D has no target
fault, resetting that key alone removes it, restoring that key on D
produces it, and no other single change reverses the fault status of
its own baseline. Score server and playback separately. Treat a different
AI selection, different setup, missing sample, changed warning type or
different state history as a recorded observation. Do not require
identical histories between different requests.

Reserve four fresh runs with limit 233, in this order. Use D, the original
with only `BuildMult` reset, D with only `BuildMult` restored and the
original. Require each prefix through 133 to match its earlier server.
Predict the same fault presence as above on each server by 233. A fault
only on a longer run could show delay. Neither outcome identifies the
affected army, establishes a bad field, or proves that construction
stopped.

## Admission and independent review

Keep the T118 cap, process, digest and recording tests, substituting
each stated limit. Match exit, stop reason, no result, states zero
through the cap inclusive, checks every 50 starting at zero, source 0
and the complete ordered reports. Require all 5,334 registrations on the
reader. The server has no registry trace. Verify the reader's
actual access operations, not just its mount list. Check each warning
and traceback. Separate the known profile fault, build warnings, the
target signature and all other faults. Retain each process verdict
separately from recording coverage, diagnostics and predictions.
A matching state never erases a fault.

Reject changed inputs, crossed cases, truncated or repeated states,
a replaced report beat or digest, omitted target evidence and confusion
of a warning with a fault. Stop on provider drift, unexpected setup,
unreadable streams or loss of the original control. Reopen the raw
captures and reproduce settings, comparisons, counts and failed
predictions independently. Publish only screened observations and
original work. These are local bounded trials on an authored field.
