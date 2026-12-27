# T100 · Identify the A29 calls on sim-32

The [T86 server](../T86/fresh-warnings.tsv) and reader each reported
nine selector faults on Outer Beacon, down from 60 on
[sim-31](../T81/fresh-warnings.tsv). The recorded game also lasted
4,300 beats longer. Do not infer that a selector was fixed because
its actor or the request disappeared from the warnings.

## Competing explanations

* The [five earlier names](../T79/attribution.md) resolve to the new
  authored slots when the same requests occur on sim-32.
* A different history prevents the earlier request, possibly even
  when the model was loaded. Without a call, leave that pair open.
* The same lookup may fail in a different model or API. Match the
  complete key and verify the requesting actor separately.

Test one frozen [recording](../T86/outcome.tsv) with two readers.
The original T86 report and the independent warning comparison
precede any instrumentation. This uses only sim-32 and the independent
Atlas field. No original data, engine change or live peer is needed.
Keep the production binaries untouched.

## Admission before attribution

1. Select A29 from group 1 at position 001. Pin the sim-32
   [manifest](../../../forms/sim-32/edition.json), eight-army
   [request](../T86/fresh.tsv), seed 4165 and focus −1. Require the
   [pinned T16 tools](../T59/a29-playback.tsv) from the earlier
   [T79 procedure](../T79/README.md). Preserve separate application
   identities for the T86 production reader, the paired plain build
   and the existing selector observer.
2. Verify installation and recording before and after each read.
   Start with the plain reader. Use a fresh private output folder,
   no personal profile, mods or network and the same playback
   settings as T79. Keep every attempted output. Open the observer
   only after validating the plain result. Use the same settings
   except for enabling the query trace and its output.
3. Require clean exit, no desync, the first result ending play
   at 49,427, 49,428 live states, 989 scheduled checks at 50-beat
   intervals from zero and both later reader states. Preserve all
   49,440 advances and 989 stored reports with source, measured beat,
   payload, position and timing. Verify all 5,334 registrations and
   the original [army outcomes](../T86/armies.tsv). Require the
   complete digests to match the original reader. Compare roles
   separately for registry, notices, data access, results and calls.
   A changed input, incomplete evidence or first divergence stops
   the comparison. Retain evidence of unrelated earlier faults.

## Classify requests

Stream the full observer file in order. Count successful calls,
ordinary misses, invalid calls and errors separately. Each error
must match a warning at its exact position with its method, model,
argument, rule, type and name. Require a corresponding positive
model read on each reader and the unique T06 registration where
applicable. Report all ambiguous calls as unresolved. Group repeated
calls without losing their multiplicities. A log position alone
cannot time the call relative to the first divergent beat.

For each of the five earlier pairs identify its model reads, actual
observed calls, result slot and error count. A read alone cannot
prove the unit performed the action. Contrast all new requests
with existing measurements on the exact same model before any new
reference query. Preserve the earlier design and its rejected
cases. Write a separate protocol for short, held validation before
proposing any new model change. Keep the cause of the changed match
end open until tested independently.
