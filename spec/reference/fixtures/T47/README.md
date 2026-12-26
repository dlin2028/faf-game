# T47 · Projectile requests on Outer Beacon and the A30 field

The long [T33](../T33/README.md) cases exercised four request names outside the [first five](../T40/requests.tsv). Identify the actual required resources before adding files. Use only the play logs on our original fields and own map scripts for this selection.

| Case | Stop | SHA-256 of recording |
| --- | --- | --- |
| A29 repeat | Limit at 28,000 | `5bb60f0b491f1ac05eee49c0162447660f10edcb6248470e6dacdb814b890e21` |
| A30 repeat | Result at 24,483 | `4adef934266486d9ecc51b05c8240845fd0972e923da25ab2e645d91f255410b` |

Count the literal warning “Could not load mesh for blueprint” for each normalized projectile path, independently in each process. Preserve zeroes and the extra occurrence on playback of A29. Do not deduplicate the counts or count follow-on script errors as additional requests. Subtract the five distinct T40 identifiers from the sorted union. Assign p01 onward to the remaining names in ASCII order.

## Admission test

Run the [T40 procedure](../T40/README.md) unchanged with the T06 final1 recording. Compare the reference and **sim-20**, each with a plain p00 control and one discrete request on a temporary entity in each instrumented run. Key every result to the original recording, process result, first differing state and check, and the complete list of additional model operations over that side's plain control. Require complete streams, the attempted operation and an unambiguous return. A missing path in sim-11 need not be missing in sim-20.

* A positive reference load with precisely one new model read determines the association. Group by read path, keeping each successful request distinct. Never predict a model name from the spelling of the request.
* When sim-20 already has that model, require a positive call and read of the corresponding path there. Such an alias adds no resources. For a failure, require the matching missing mesh diagnostic and absence of the model in the pinned manifest before adding a design. Inspect only the fixed signature, version and required joint count of the uniquely observed stored member under the [measurement rules](../../rights.md).
* A missing call, ambiguous read, nonmatching path, unaccounted warning or crash remains an open case. Preserve state and check differences even when model resolution succeeds.

Specify any new shape and test it against the isolated controls again. Use unchanged older recordings to separate model resolution from later changes in game state. The capped A29 recording cannot prove a winner. A fresh simulation must supply its own playback and end evidence.
