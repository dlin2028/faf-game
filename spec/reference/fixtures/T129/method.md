# T129. What does a commander ask the engine to build?

The [AI fault](../T126/findings.md) followed a combination of a
particular starting point and a requested personality in the
[T128 position exchange](../T128/method.md). Moving two mass
markers left the fault counts unchanged. No error message named the
army. Test the actual calls made by each brain in these games.

The pinned public interfaces distinguish [choosing a structure](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/ai/CAiBrainLuaFunctions.cpp#L1308-L1349)
from [finding a placement](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/ai/CAiBrainLuaGetters.cpp#L907-L1231).
A missing blueprint, a missing placement, an incomplete location and
a later Lua error are different observations. There can also be no
visible call. A native entry can be reached by a previously retained
function, outside the measured method lookup.

## Observe only private scenario runs

Use the same ordinary FAF 3840 installation, tools, headers, six
players, settings, focus, setup, provider, warning and recording
checks as T128. Keep the 233 cap. Use only the already generated
private T128 map variants. Preserve each original scenario, save,
terrain and script. Give each observation its own fresh input tree,
mount the new directory in the same last position, and change only
the diagnostic script bytes within that copy. Keep the same virtual
path. No extra hook, library, client substitution, protocol, mod,
original installation or application patch. Never use these scripts
in a playable build or network game.

Keep the existing population and start callbacks. At the beginning
and end of population and at the beginning of start, record a phase,
the simulation tick and the available brain slots 1 through 6. On the
first appearance of each brain, read the army index and install only
per-instance forwarding functions for the following public calls.
Reject an index mismatch, repeated installation, changed receiver,
inaccessible method or lost forwarding function. Do not replace a
shared class, inspect a function body or catch and suppress errors.

| Method | Required fields, in addition to the common fields |
| --- | --- |
| `DecideWhatToBuild` | Builder presence, building type, template presence, returned blueprint or nil |
| `FindPlaceToBuild` | Type, blueprint, template presence, relative flag, builder presence, optional alliance, X, Z and threat ceiling, location or nil |
| `CanBuildStructureAt` | Blueprint, input location and returned boolean |

Record chronological sequence, army, tick from `GetGameTick`, method,
arity, argument shapes, return shape and return tick. For position
tables keep the first three numeric keys in order including nil.
Keep raw coordinates in private logs. Do not log template contents,
look up hidden caller state, enumerate the world, query a new placement,
repeat a native call, issue an order, change a reservation, request
random numbers or alter a returned object. In particular, do not
try to confirm a denial by calling the same method a second time.

Forward the exact receiver and arguments once, preserving absent,
interior nil and trailing nil arguments. Verify arity with a private
round trip of four synthetic values, second and fourth nil, before
installation. Each of the three public methods has one return slot.
Record that slot including nil and return it unmodified. Reject
unexpected arity, an invalid log field, missing phase, discontinuous
sequence, unmatched entry and exit or an unmeasured slot. Use a fixed
upper bound of 25,000 observed calls per process. Record a diagnostic
failure rather than accepting a shortened stream.

## Comparison order

1. Reopen two sealed recordings with the ordinary T128 input to
   confirm the baseline. Use EE02-00 and R-00. Require each entire
   reader history, reports, warnings, selected AI, registry and
   expected process result from the original run. Verify recording,
   script and installed identities again.
2. Read the same two recordings with the observed inputs, once each.
   Require exact parity with the ordinary playback on the above
   facts, including the extra reader-only states. Require at least
   one reported build choice or placement on EE02-00. If there are
   none, retain the unobserved result and stop the comparison.
   Test a second reading of EE02-00 for identical call rows.
3. On parity, read EE02-S, R-S, EE00-00, EE16-00, EE18-00, DD63-00,
   EE18-33, DD63-33, U-00, U-33 and U-I16. Require the same historical
   checks for each. Compare the four EE02 and R combinations
   separately. For the two original grids and the U trials compare
   all calls on each marker change with the matching roster on 00.
4. Use fresh observed servers and readers on EE02-00, R-00, EE02-S,
   R-S, EE16-00 and DD63-00. Require each of the 234 states and five
   checks of the appropriate original server, ordered native report
   beats and digests, all diagnostic counts and no unexpected command.
   Check actual delivery positions for validity and report each change. Compare the call
   streams through tick 233 across all three observed roles. Retain
   tick 233 separately if a server omits work after publication at
   that boundary. Preserve extra reader-only calls and states, and
   any unmatched rows, separately. Do not credit a partial history
   as a full match.

## Predictions before launch

For EE02 and R predict one affected brain exactly when the adaptive
personality occupies the original home of army 2. On EE16 predict the
tech personality at home 5 and on EE18, DD63 and U predict the two
brains occupying homes 2 and 5. Predict no affected brain on EE00.
For each predicted brain expect a nonempty blueprint choice followed
by a failed placement, with two missing location returns through
the live interval. Predict no such sequence elsewhere. The competing
choice explanation predicts two nil blueprint returns per affected
brain. Count missing choice, nil placement, malformed location and
boolean rejection separately per army, type, tick and role. For pairing,
use the most recent earlier choice of the same type on that brain,
requiring the same nonempty returned and requested blueprint. Keep
unpaired rows. Do not infer a one-to-one causal link between an
observed call and a Lua error from adjacent log lines.

Seal the program, script, byte identities, 13 source trials, 16
fixed playbacks and six fresh pairs before running. Stop on identity
drift, unexpected simulation change, new error or failed observer.
Keep startup, recording, measurement, AI behavior and prediction
verdicts distinct. Require an independent recount and negative tests
for changed actor, tick, field, argument count, return, order, report,
result, caller, altered state and silent or incomplete observation.
A passing comparison cannot establish that all code paths were
observed, repair the fault, identify an unmeasured caller or prove
compatibility with another build.
