# D2 clock control and conditional binding repeat, revision 2

Frozen separately before any revision 2 implementation or measurement.
The first revision stays rejected. Its U owner appeared at tick 5 and
armed at 7. The predicted gap was three. The matched reader and server
rows do not repair this admission failure. Keep the original evidence.
The prior [fixture contract](BASE.md) still governs all inputs, scalar
predictions, control order, release behavior and the unmeasured reserve
except for the explicit changes below. Continue using its pinned sim-32
kit, local tools, independent field and controller identities. This is
private diagnostic evidence only.

## Scheduling alternatives

T62 timing in the independent project's
spec/reference/fixtures/T62/timing.md reports first WaitTicks(5) at 5,
then waits of 5, 15 and 30 with elapsed steps 4, 14 and 29. T90's
first U control requested 3 and observed 2 after creating a unit.
Three explanations survive. Subsequent waits could consume max(1,n-1)
simulation ticks. Every wait could take n ticks except around a unit
creation. The offset could depend on the starting tick or the wall
clock. The cheapest distinction is to measure parallel waits without
any actor operations, then repeat at a second tick in the same run.

## Clock-only phase

Use phase clock, variant U. Both synthetic blueprints set VisionRadius
to 2 to remove the warnings from 1. Leave the same U clip and meshes
present. Run normal army initialization and no synthetic unit creation,
animation, attachment, orders, or pose reads. Only the scenario script
changes between clock U and the conditional first U repeat. The script
uses D2V2 markers. Birth, arm, animation and wake events are forbidden
in clock logs. Keep the scenario file and match bytes fixed.

From OnStart fork a separate observer. It waits 5, logs begin at tick 5,
then logs one pulse after each of thirteen WaitTicks(1) calls at ticks
6 through 18. Log end at 18 after the final pulse. Each independent
worker starts from OnStart and waits its initial delay once. Record the
tick before and after its second wait with the requested initial delay
and the second argument. Parallel workers share no counters or clocks.
The reported time source for all rows is GetGameTick().

| First delay and exact start | Second arguments | Predicted ends | Alternative ends for full delays |
| --- | --- | --- | --- |
| 5 | 2, 3, 4, 5 | 6, 7, 8, 9 | 7, 8, 9, 10 |
| 11 | 2, 3, 4, 5, 7 | 12, 13, 14, 15, 17 | 13, 14, 15, 16, 18 |

The second start and argument 7 independently challenge a local offset.
Require nine starts, nine finishes, begin, thirteen pulses and end in
nondecreasing tick order. Within the same tick accept either thread
order. The observer emits its own end last. Reject duplicates, missing
or extra rows, wrong labels, starts, ends, pulse ordinal or elapsed
steps. Reject a new fault. Never infer a wait length from the animator.
Check the server and ordinary focus -1 reader independently. Compare
the full live state and check streams as separate controls. Stop if
either clock fails. Keep the first disagreement and the full logs.

## Conditional repeat

Only after both clock results qualify, use the measured unique delay
for three elapsed ticks at both starts. The frozen prediction is 4.
If any part disagrees, stop. Do not pick a different argument. Run a
fresh first U through both roles. Require spawn exactly at 5 and arm
exactly at 8. Keep the four samples at 9, 10, 11 and 12, and WaitFor
wake at 10. Retain the prior attachment samples through 14. No change
to sample order or values is authorized. Change the log marker to D2V2
and require the new receipt. Recheck a separate same-kit clock input
and raw clock log with the corresponding role before accepting each
controller log. Keep the reserve entirely unmeasured until later review.

## Fault classification

Default to no fault. Count non-fault warnings for review. Reject callback,
script, engine or unknown faults, extra tracebacks, the obsolete radius
warning, and every fault during or after measurement. For an explicitly
supplied unrelated control only, permit one pre-begin SessionInit warning
for the userinit.lua line 9 nil GetPreference call. Require a byte-identical
warning line in both files, each immediately followed by nine ASCII spaces
and the exact header "stack traceback:". Require one traceback per log.
The screened complete warning line, excluding CR and LF, hashes to
15a165267c934150edb447cdba8d9e7b287590cd64a65b0c1791abc7a95ea079
under SHA-256. Do not publish the private path. Refuse a D2 control,
an altered message or a second exception. Record the signature, control
digest and count as a qualified exception, never a clean run. The
assessor independently verifies the external control's provenance,
startup phase, traceback body, same kit, role and all other diagnostics.
Keep all raw logs, attempts and receipts private.
