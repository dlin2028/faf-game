# T79 · Identify five remaining selector faults on Outer Beacon

The [T71 census](../T71/fresh-warnings.tsv) records 60 selector faults on
each side of the same eight-army A29 game. The server and reader logs
agree on the [ordered requests](warnings.tsv). They show 57 calls to
`CreateAttachedEmitter` and three to `CreateLightParticle`. Only the
22 `Exhaust_Center` warnings name an actor, XSL0303. The
[native observation](attribution.md) identifies all five requesters.
The [creation-field controls](short.md) measured five reference slots.
Sim-30 missed each of those names on the corresponding model.

The first and last columns are **warning positions** starting at 1.
Expand each inclusive interval to its selector, actor, method and caller.
Use a dash when the log omits the actor. Hash the UTF-8 tab-separated
rows in order with one LF after each row and no heading. The sequence
does not carry a simulation beat.

## Freeze the sim-30 case

Use the [T71 recording](../T71/outcome.tsv) from batch 1, position 001.
Keep the [request](../T71/fresh.tsv), seed 4165, focus −1, eight seats,
command history, [sim-30 manifest](../../../forms/sim-30/edition.json)
and [outcomes](../T71/armies.tsv). Preserve the 45,143 advances, 903
stored reports, computed checks, exact warning order and all shutdown
states. The [sim-26 A29](../T59/a29.md) used the same match input.
Its [history differs](../T71/compare.tsv) beginning at state 14,399.
Use it only for prior controls on an identical model and name.

## Establish the requester

1. Follow [T57](../T57/README.md). Run one complete ordinary repeat and
   one complete selector observation serially with the
   [pinned T16 tools](../T59/a29-playback.tsv)
   and fresh private profiles. Compare both to the original T71 reader.
   Check the tool hashes, recording and installation before and after.
2. Require exit 0, no crash, no mismatches and the game end at beat
   45,127. Match the server through that beat on all 45,128 states and
   903 checks from beat 0 through 45,100. Match the original reader on
   states 45,128 and 45,129, all checks and all 5,334
   [ordered registrations](../T02/registry.tsv). Verify report sources, timing,
   values and all eight army results. Compare warning categories in order.
   Separate any profile startup notice. Preserve access count differences.
3. Stream the observed calls. Count ordinary misses, invalid operations
   and errors separately. Match each error to its warning in order by
   exact selector, stack method and actor when named. Group by loaded
   model, actor, binding, argument, rule, selector type and value. One
   warning group can contain several model groups.
4. Require a unique positive model read on all three readers and a
   unique [T06 registration](../T06/actors.tsv). Resolve any reported actor
   against that registration. Keep disagreements, missing calls and
   ambiguous models unresolved. Freeze the measured request sequence
   before any short test.

## Test only confirmed pairs

Check prior measurements by exact model and name, including earlier
misses. [T46](../T46/a29-model-queries.tsv) measured `Turret_Muzzle04` on
XAA0305. [T06](../T06/model-queries.tsv) and [T16](../T16/model-queries.tsv)
measured `Char02` on UEA0104 and URA0107. Those hits do not identify a
current requester. A prior result that conflicts with a new error needs
investigation. Never borrow an index from a different model.

For each unmeasured pair follow the [T59 procedure](../T59/README.md).
Group the requested names by T06 field. Run plain and observed readers
on each provider, using sim-30 and the authorized, read-only reference
with the same FAF 3840 rules. In the observed creation script only, call
`IsValidBone` once for each selected unit and name at registration.
Match the logged boolean with the native test result and positive read.
Require a bounded zero-based reference hit and a sim-30 miss on the
identical model before reporting a new binding.

Compare all [61 states and two computed checks](../T06/samples.tsv)
within each provider. Require the reference to reproduce T06. Preserve
differences between providers and compare shutdown rows separately.
Count actual reports independently. [Final3 lacks the report at beat
50](../T59/a29-coverage.tsv). Its [reader stops after 64 states](../T06/runs.tsv).
The three other creation fields have 73 states each. The
[previous sim-30 controls](../T71/coverage.tsv) differ from the reference
at states 5 through 60 and check 50 on all four fields. The absent
report on final3 hides that difference from the mismatch count.
Preserve mismatches, exits, warnings and failed controls.

Publish only [screened evidence](../../rights.md). Exclude recordings,
private paths, raw logs, art, transforms and unobserved names. A measured
lookup establishes no model geometry, gameplay parity or lobby result.
Any model change requires a separate design and test.
