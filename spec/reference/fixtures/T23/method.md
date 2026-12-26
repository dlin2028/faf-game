# T23 late reader diagnostics

Check the ten sim-5 natural finish trials and isolate missing provider inputs. Keep the native replay test, cross-provider controls, and lookup evidence separate.

## Reproduce the log review

1. Use the local sim-5 runs numbered 001 through 010. Check each recording against the request SHA-256. Verify the independent map, match digest, seed 4165, scenario file, and focus -1. Check the server result, reader exit, final verdict, and native registry.
2. Parse each recording in the local reader's advance-to-EOF mode. Compare every live published state against the same beat under independent playback. Compare each scheduled native digest against the reader and the recorded VerifyChecksum reports separately. Record any missing or extra reports. Preserve the trial's original verdict.
3. Count all lines beginning with `warning:` per process in the full log. Use one mutually exclusive category per line. Check that the sum matches the ordinary trial counter. Keep the reader's two shutdown states out of the live comparison. A log row has no beat and cannot explain a difference in state.
4. Use the independent field, recording, and focus of the indicated trial in each additional run. Keep the mounted rules and replacement wreck fixed. Use the ordinary and selector readers pinned in the model query specification. Keep the local profile, cache, preferences, temporary files, and vault private to each process. Run one process at a time.
5. Compare each sim-5 observer to its original plain reader. Check the entire ordered registry, all published states and scheduled checks, reader verdict, and warning counts. For the reference arms, report the first state and check differences within overlap. Do not pair operations after the first state difference. See [comparisons](comparisons.tsv).

## Reproduce the provider input checks

* Match each observed model basename to one successful data operation. Confirm the requested selector's exact spelling, API, argument position, rule, and result. Separate required errors and ordinary misses. Check previous observations on that exact model in T01 through T04, T06, T14, T15, and T16. Keep only new requests in [requests](requests.tsv).
* Use the T16 validity procedure for each identified T06 actor and measured request. Keep the recording, independent map, and focus fixed. Test only that actor's observed names at the T15 registration point. Compare each provider against its own ordinary T06 reader through beat 60. Keep the native result and the logged validity. A validity check establishes a binding only.
* Use successful reference data reads for newly required dependencies. Check the winning provider and virtual path. Exclude presence-only events and inputs already recorded in the model, animation, and D07 tables. Record version and addressable slot count for SCM. Record version, frame count, and exact float32 duration for SCA. Reject ambiguous members, unsupported encoding, invalid header identity, or counts outside 1 through 65,535. Exclude poses, labels from the assets, geometry, motion data, and imagery.
* Keep the [trials](trials.tsv), [warning counts](warnings.tsv), and [selector totals](selectors.tsv) separate. A dash in a difference column means all overlapping samples agreed. An absent call cannot establish a missing reference binding.

## Test the shield request separately

The reference run of 010 ended without a shield model read. Use an isolated T06 final1 control for this request.

1. Use a private copy of the independent final1 field and the same final1 recording under each provider. Keep the same copy of the test script in both arms. Compare against each provider's ordinary final1 playback.
2. At the first registration, create a temporary entity with the registered unit as owner. Call `SetMesh('/effects/entities/ShieldSection01/ShieldSection01_mesh')` in a protected call. Record only the start, Boolean outcome, and completion. Destroy the entity.
3. Verify the ordered registry and the first 61 states and two checks. Report any drift against ordinary playback and between the two modified runs. Require a successful reference call with a single new model data read absent from the ordinary control. Require the exact mesh warning and a failed call on sim-5.
4. Record the [isolated outcome](shield.tsv) separately. Use the positive read to identify the actual path. The requested blueprint can refer to a different model basename.

## Validate the tables

Run `node validate.mjs` in the T23 fixture directory. The checker joins the [access results](access.tsv) to the measured models and clips. It checks the requests against the named controls and prior measurements. It also checks each trial's report coverage and the drift recorded for each comparison. A table check cannot reproduce the private native trials.
