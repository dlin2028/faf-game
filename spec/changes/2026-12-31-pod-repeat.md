# T575 · Damage on a replacement engineering pod

Retain the complete [T572](2026-12-31-pod-damage.md) setup,
operations, cap and checks. Under those inputs T572 does not
select the engine or exhaust slots. Its first lifetime is
destroyed at 117. A new lifetime first appears at 366 and is
repairing in Air by 367, with the same numeric ID of 4.

Add one more five-hit sequence beginning at script tick 372.
The replacement must be alive, detached and in Air before
each hit. Acquire a fresh handle at 372, only after destruction
of the first one. Keep that handle through the sequence.
Preserve the first five hits, every production and repair input
and the native random stream. Observe callback, argument,
world position and orientation as in T572. Keep evidence
separate for each lifetime and for each actually selected slot.
Record later destruction and any new replacement through 900.
A missing lifetime, incomplete hit sequence or duplicate
callback from a retired handle invalidates the control.

Require identical observations up to the first new command
within each arm when compared with T572, then compare both arms
and providers for neutral instrumentation and matching simulation.
Do not count every recorded parent as an emitter target.
