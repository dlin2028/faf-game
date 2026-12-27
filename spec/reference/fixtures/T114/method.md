# T114. Distinguish view delivery from state and binding changes

[T110](../T110/method.md) stopped its short series on its eighth
ordinary run. The second sim-34 final2 file had 76 packets and the
first had 74. Both recorded 73 states. Preserve the failed repeat,
its recorded lengths and the unopened roles. This follow-up starts
in a separate directory. No attempt here can replace a T110 role.

## Competing predictions

An edition effect on the live history should recur on both readings
of that edition at corresponding live keys. An effect confined to
publishing extra terminal views could change the total packet count
while preserving every prior packet, state and measured check.
A later packet with a changed lane, key, digest or order would refute
the narrower repeated-terminal-payload explanation. An observed name
hit requires the expected actor, operation and physical slot even
when the rest of the history agrees.

The [view observer](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/headless/ReplayViewPacketCheck.cpp#L264-L307)
counts sync callbacks. The [reader loop](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/headless/ReplayRunner.cpp#L1239-L1519)
consumes state through game over and later detaches the observer.
Measure both lengths. These call sites alone cannot identify the
cause of an extra packet.

## Fresh schedule

Use [T110 admission and creation controls](../T110/method.md#admit-the-inputs)
without changing recordings, versions, mounts, concurrency within a
pass, switches or readers. Start only one short pass at a time. Use
new profiles and verify the full inputs around each pass. Admit all
four immutable R and F stream sets before launch. Reopen T110
passes 07 and 08 separately to test the classifier.

1. For final2, final4, final3 and final1 in that order, run sim-33,
   sim-34, sim-34 and sim-33. This places both editions at early and
   late positions in a fresh run. Keep the exact full-repeat test
   within each edition and the full F comparison of each run.
2. For each pass check exact exit, report bytes, native notices and
   full registrations. Require the precise state and computed check
   lengths, beats and values of F, including all shutdown states.
   Compare every ordered packet and entry to F on the intersection.
   Require **all** its original rows, including the historical
   shutdown. Verify every entry count against its packet, every
   ordinal in sequence and EOF against the native count. Require
   lanes c, u, e, n and d to match counts one through five, with
   the sixth count zero as in these controls. Separate the first
   61 views, the historical shutdown interval and all extras. Report a
   missing entry, packet, state or key as a failed comparison.
3. Count every excess packet as a full-stream inequality. Separately
   classify whether every such packet and all its entries reproduce
   the final complete F payload in exactly the same order, excluding
   only the leading beat number. Preserve raw rows and counts. Report
   first and last unmatched beat and the number of extra entries even
   when every payload repeats. Never discard, truncate, pad or renumber
   the captured streams. A comparison with differing lengths never
   earns exact repeat status.
4. As a distinct test compare each live interval from beat 0 through
   60 to R and F as in T110. Count the five classes for every ordered
   entry. Require 60,092 live entries per four-case set, no change
   from F and the [historical differences](../T85/ordinary-coverage.tsv)
   against R. Compare the later intersection separately. Keep the
   two stored mismatches, the missing final3 report at 50, its
   computed difference and the matching final4 distinct.
5. Test creation bindings in separate paired passes. Require complete
   ordinary evidence for the applicable case in both editions.
   Run final3 first and keep final1 unopened until all final3 controls
   qualify. For each use sim-33 then sim-34, ordinary original script
   then observed [T104 probe](../T104/method.md). Require all four
   ordinary comparisons of that case to agree on all states, checks,
   registrations, notices, report results and exits. Require the same
   evidence on both probe roles. Require all seven paired target
   observations at the [specified indices](../T104/results.tsv) and
   all [five controls](../T104/controls.tsv) with the [recorded
   multiplicities](../T104/observed-controls.tsv). UEB0101's miss
   occurs twice. Keep both occurrences.
   An observed hit answers only the selector question.

Reject a pass for changed identity, incomplete evidence, different
state or check, order change, incorrect count or inconsistent native
outcome. Stop the relevant case on any such change or a terminal
payload that fails the narrower prediction. Preserve independent
cases and all unattempted roles. The only additional observation that
allows continued diagnostics in that case is an exactly repeated
terminal payload in an explicitly failed full-stream comparison.

An independent reader must reconstruct all counts from original
files, verify stream identities and reject mutations of keys, beat
order, lane sizes, duplicate count, native totals, final payload,
probe result or metadata. Publish only screened evidence. No finding
about shutdown delivery can establish reference parity, rights to
stock fields or a service result.
