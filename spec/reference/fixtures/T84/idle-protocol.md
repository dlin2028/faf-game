# T84 · Idle and activity checks on the creation fields

Run the first comparison in [T84](README.md) with the same
[T76 controls](../T76/interventions-controls.tsv), script, replay,
field, view subject, reader and file access checks. Keep one observer
per recording, identical for both arms. Only the following exact
[cases](cases.tsv) enter the observer.

| Field | Arms | Registered key | Actor sequence | Owner | Object | Idle comparison |
| --- | --- | --- | ---: | ---: | ---: | --- |
| final2 | R, 01B | ual0401 | 91 | 95 | 1342177287 | Eligible |
| final3 | R, 02C | url0402 | 92 | 94 | 1342177294 | Eligible |
| final3 | R, 02C | url0001 | 0 | 0 | 1342177280 | Never |

## Identity and idle gate

Use the exact decimal strings for both IDs, including zero. On each
tick require the live owner from the public lookup to equal the
registered handle and to return the expected unit key and ID.
Check the object at its exact ID and require the same handle while
present. Compare parent and launcher handles directly to the owner.
Do not follow other links or dereference a missing or expired handle.
An identity failure or unavailable flag cannot establish inactivity.

For the eligible pair only, make disqualification permanent at the
first failed tick from 5 through 8 inclusive. Check the callback tick,
both identities, direct relationships, explicitly disabled status,
no issued command, owner idle, and no movement, attack, building,
construction of the owner or attachment. The sealed field issues no
order until 9. Check the order hook as well as the public idle flag.
Use no command contents or target inspection. An unsupported or
uncertain result closes the gate.

After passing the non-spatial checks at 5, privately retain a copy of
only the owner's current position and heading for equality testing.
Tick 5 is a creation transient. At 8, require the non-spatial checks
again and exact component equality to those owner values. Drop the
copy on failure. A failed gate records the first reason and tick,
with no dependent spatial query. On success only, take one ordinary
position and orientation of the disabled gameplay object and the
owner orientation at 8. Compare the pair in the owner's frame only
when both arms qualify and pass native admission. Keep every raw value
private under the [T78 scope](../T78/README.md).

Use the owner rotation inverse on the world displacement and on the
object orientation, in WXYZ order. Treat opposite quaternion signs
as equivalent. Do not apply a model scale or derive an attachment
transform. A discrepancy requires the independent heading control
before a design proposal. No spatial query for URL0001, during an
order or on a moving or active pair. Do not inspect joint, mesh,
animation, helper, trajectory or target data.

## Non-spatial events

Start at the end of creation on tick 5. Sample each selected pair
once per tick through 60. On tick 9 take the sample at the original
move loop's completion, using its unchanged order result. Keep only
initial status and transitions of presence, identity, enabled state,
movement, attack, building, idle and command completion. Verify all
56 ticks per pair. A missing flag stays unknown. Report acceptance,
each movement interval, the first subsequent idle after movement
with the order complete, attack, build, activation, first appearance,
disappearance and an outstanding order at the cap. A presence already
observed on 5 is left-censored. Use the [plain keys](cases.tsv) for
the recorded birth and [T39 method](../T39/findings.md) for idle
and completion. An absent observation alone cannot establish death.
Keep activity and [file sensitivity](intervals.tsv) distinct.

Require observed and matching plain state, checks, views, ordered
entries and registration files to agree completely. Verify input
identities, actual operations, original move acceptance, recorded
reports, faults and warnings. Retain incomplete passes apart. Report
computed checks 0 and 50 separately from the stored reports. Only
final2 carries both. This experiment cannot establish gameplay
outside these fields or service interoperability.
