# T132. Does the failing calculation use the third placement key?

A builder and a two-number energy placement coincided with every
predicted fault on the [T129 playbacks](../T129/findings.md).
[T131](../T131/findings.md) retained both signals after moving the
hydrocarbon sites. A missing third key is ordinary for a selected
template entry. The [placement routine](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/ai/CAiBrainLuaGetters.cpp#L1097-L1231)
returns the selected entry itself. Determine whether a later caller
reads that missing key and whether the logged operand type follows
its value. Separate a plain lookup from a change in the error.

## Private replay controls

Use the closed [T128](../T128/method.md) recordings corresponding
to the following [T129 fixed trials](../T129/calls.tsv).
Keep the pinned FAF 3840 sim-34 installation, tools, effects,
six players, maps, flags, normal hooks, focus −1, settings, exact
recordings and 233 live limit. Use a new directory, tool copies,
profile, init and complete four-file map tree per read. Change only
the private scenario's script. Never change a package, installed
model, shared entry, original map, recording or prior measurement.
Keep the extra map mount above installed content. No server, client,
service or other observer participates. None of these scripts is a
playable installation input.

| Order | Case | T129 | Target army | Home | Tick | Call | Energy blueprint | Target faults |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| 1 | EE02-00 | 05 | 2 | 2 | 131 | 2108 | urb1101 | 1 |
| 2 | R-00 | 06 | — | — | — | — | — | 0 |
| 3 | EE02-S | 08 | — | — | — | — | — | 0 |
| 4 | R-S | 09 | 6 | 2 | 131 | 2108 | urb1101 | 1 |
| 5 | EE16-00 | 11 | 5 | 5 | 127 | 2108 | ueb1101 | 1 |
| 6 | U-00 | 16 | 5 then 2 | 5 then 2 | 127 then 131 | 3051 then 3054 | ueb1101 then urb1101 | 2 |

The table restates observed controls. A target is every
`FindPlaceToBuild` for `T1EnergyProduction` with a builder and
a two-number return. Verify the [exact forwarded arguments and
results](../T129/bindings.md) against the prior trial. Require
relative mode and a single table return with keys 1 and 2 equal
to 0 and −1 respectively. Keep the paired origin from the call.
Do not infer any world position from those two numbers alone.
A missing, additional or changed target fails the control.

## Vary only the returned value

Seal files, tool and installation identities, input and output
paths, order, controls, predictions and program before launch.
Retain the two T129 probes' arity, phase, binding, index, receiver
and forwarding checks. Keep every original entry and return log
line, including the original numeric keys measured before any
substitution. Use one worker. For the first two cases run each of
the following arms in order, both cases per arm. Stop on a failed
admission. Use the other four cases in the same arm order only
after qualifying the first pair. Do not score a case twice.

| Arm | Script action at the target |
| --- | --- |
| O | Unchanged ordinary script |
| T | Exact T129 forwarding script |
| S | Inspect shape and pass the original object |
| C | Pass a new plain table with just the same two numeric entries |
| N | Same copy with a missing-key handler returning nil |
| F | Same handler returning false for numeric key 3 only, nil otherwise |

O and T supply the baseline. S through F must first prove the
required primitives work on a private test table at tick zero.
Use a metatable whose `__index` counts a missing numeric key 3
and returns nil, read it once and check that raw access still gives
nil. Verify traversal finds only keys 1 and 2, present values bypass
the handler and no extra access occurred. Do not probe any shared
template. At the target require the observed original to have no
metatable and exactly two raw fields. Verify these by raw access,
type and enumeration. Log the tick, call, slot, field count and
checks. Refuse an unexpected shape with no substitution. Never
change a non-target return. Do not inspect a function body or
suppress an error.

For C, N and F require a new identity. For N and F attach a fresh
[missing-key handler](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/lua/LuaObjectVm.inl#L2733-L2787)
only to that new table. Log each miss with its ordinal per copy,
call, slot, observation tick, key type, whether it is numeric 3,
and the type actually returned. Limit misses to 128 per copy.
Do not log arbitrary key strings. The observer may neither inspect
the copy after handoff nor call an additional method. Keep the
entry, return, shape, lookup, warning and publication sequences.
Distinguish log order from a simulation tick known independently.

## Falsifiable predictions

Require O, T, S, C and N to reproduce every ordinary state,
computed check, warning in order, selected AI, registration, process
verdict and all recorded reports, including delivery. Require all
T through N original calls to reproduce T129 exactly and each other.
Compare the entire reader tail. Require matching normalized access
to installed inputs. Preserve every extra operation. Check the
fixed recording before and after every reading. Record missing
dependencies, inaccessible primitives, probe failure, changed
identity effects and incomplete coverage separately. Any divergence
on S, C or N stops the study before the next arm.

Predict at least one numeric key 3 miss on N for every target, on
the same tick after its original return and before the corresponding
fault in log order. Predict no other miss. For F predict the same
lookup sequence. The [arithmetic diagnostic](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/lua/LuaObjectDebugCall.inl#L575-L637)
can name a nonnumeric operand. Predict that the error type changes
from nil to boolean at the same `aiutilities.lua` line 3526 and
`GetBuildLocation` frame for each such read. Predict no other
difference from N through the entire history. On a negative case
expect neither a substitution nor a miss nor a target fault.
A missing lookup contradicts the direct ordinary read prediction.
Still score F if all N control requirements pass.

On F compare identities and the entire common prefix first.
A difference before the intended lookup invalidates attribution.
Keep any later state, call, message, result, report or timing
difference with its first position. A new fault, a changed stack,
an early stop or a lost sample is inconclusive for the operand.
A matching error-type change supports a link on the measured path.
An unchanged nil error after a verified read weighs against this
value being the reported operand. Aliases, copies, raw access and
other missing fields remain possible. A log without an army does
not acquire one from proximity. Never supply a guessed numeric
coordinate, change a build decision in a playable provider or
infer a fix from this diagnostic.

Independently recount the retained evidence. Exercise wrong army,
tick, call, type, arity, target, coordinate, missing or added key,
metatable, reordered probe, false trigger, wrong handler result,
invented lookup, changed warning frame, missing state, bad check,
report position, registration, mount, changed input and unequal
tail. Keep refusals and all unread cases visible. Publish only
screened measurements and original work.
