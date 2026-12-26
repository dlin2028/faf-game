# T26 follow-on trail request

The reference model for `uea0204` resolves `Contrail_Right` at slot **1**. Sim-8 missed this exact request. The T23 result for `Contrail_Left` at slot 2 remains unchanged.

## Historical playback

The [two readers](playback.tsv) used the same T23 case 010 recording on the independent Relay Selenic Reaches field. The recording digest and the four field files matched. Both readers used focus −1, matched the 5,334 registry entries, and read `/units/uea0204/uea0204_lod0.scm` once.

| Reader | Game end | Published states | Scheduled checks | Native mismatches | Left errors | Right errors |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original sim-5 | 19,919 | 19,922 | 399 | 0 | 48 | 0 |
| Historical sim-8 | 12,415 | 12,418 | 249 | 246 | 0 | 12 |

The sim-8 reader first differed from both the original server and the original reader at state 104 and check 150. Counts include each reader's shutdown tail. The 273 warnings in the sim-8 log include 246 checksum mismatches. Each of the 12 named failures identifies `uea0204`, the motion callback, and the `CreateTrail` call in `CreateContrails`. The same log contains a separate nil argument in `GetThreatAtPosition`.

These are error counts. They do not count successful calls. The earlier failure could have prevented later operations. The logs do not establish how often either trail succeeded or what caused the change in match length.

## Isolated control

Use the [T06](../T06/runs.tsv) final1 recording, the same generated field, the T23 wreck provider, and focus −1. Run the plain reader and the T16 observer under each provider. At the T15 registration point in the private observer copy, call `unit:IsValidBone('Contrail_Right')` once on `uea0204`. Confirm the exact request, model, result, and positive model load in the native traces.

Each observer matched its own plain reader over 61 live states and two scheduled checks. Both providers read the same model path once per run. The reference resolved [slot 1](model-queries.tsv). Sim-8 returned a [validity miss](targets.tsv). The first differences [between providers](runs.tsv) were state 5 and check 50. This test establishes a binding only. A later package needs its own trail callback test.

Run `node validate.mjs` in the fixture directory to check the tables against the earlier observations.
