# T132. Test the engine's default table behavior

The [first attempt](method.md) stopped before the first target.
O and T admitted both pilots. S on EE02-00 rejected its own fresh
two-field test table at tick zero. It expected `getmetatable(test)`
to be nil. The first state already differed. The reader reported
game end at 31, 34 states, one check, zero mismatches and exit
code 0. Ordinary playback had 245 states and five checks, with
no end. The study refused the run even though the process succeeded.
There were four admitted controls, one refusal and 31 unread
cases. No lookup or arithmetic prediction was scored.

| Private artifact | SHA-256 |
| --- | --- |
| Initial plan | `152eaa68d7b575faedbee2743ab271648bea81df1e046536505329ca8a85ba03` |
| Pilot O | `9e1392df45ae46cea490d62f6e8331617a4a5af313ee8c030ef2d797548103a5` |
| Pilot T | `e14ac4ffc4fdc6e954f0b99a2e9f82627b78f8d5466466f9094dd497db88ce0c` |
| Pilot S | `a25ad2aa0a5764acc4e7c3867a7885205359b41cb2a8b423eb084db96719c2ec` |

## Why a new control is needed

In the pinned engine, [a fresh table](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/lua/LuaObjectCode.inl#L511-L523)
has a [default table metatable](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/lua/LuaObject.cpp#L261-L270).
The VM [initializes a table per type](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/lua/LuaObjectVm.inl#L3214-L3232).
The API [pushes a table](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/lua/LuaObjectApi.inl#L658-L670).
The [Lua-facing operation](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/lua/LuaObjectTableMathLib.inl#L965-L978)
can instead return a protection value. Comparing its result with
nil cannot establish whether a table has custom lookup behavior.

## Second attempt

Keep the first attempt closed. Seal a new plan and directories.
Repeat every control in the original order using unchanged O
and T. Apply this amendment to S, C, N and F only. All inputs,
targets, predictions, history checks, refusals, independent recount
and stopping rules in the [method](method.md) still apply. The
replacement for the original no-metatable condition is observable
agreement with the default below.

1. At tick zero require the original primitives and
   [raw identity](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/lua/LuaObjectTableMathLib.inl#L1025-L1034).
   Make two separate literal tables. Require different raw
   identities and the same visible metatable by raw identity.
   Require its type to be table. It must have no raw `__index`,
   `__newindex`, `__eq` or `__metatable`. Never set a field on
   this object. Keep its identity privately until the run ends.
2. Require a raw and ordinary miss on numeric key 3 on a fresh
   test pair before attaching the handler. Attach only to the
   test pair. Require the new, visible handler table to have the
   identity supplied, distinct from the default. Check that the
   other fresh table still has the default. Run all original
   present-key, raw access, enumeration and missing-key tests.
   Emit a single success marker specific to these checks before
   accepting any observation.
3. At each target require the original row and every new copy
   before binding to show the stored default with all four
   fields absent. Require raw identity inequality for copies
   and raw identity equality for any installed handler. Verify
   the original remains under the default after binding a copy.
   Retain the two raw entries and all earlier checks. Log which
   comparisons passed without printing any address or arbitrary
   key. Require these confirmations at their original positions.
   Refuse missing, changed, duplicate or misplaced markers.
4. Repeat the original negative controls. Include wrong visible
   default, a stale first-attempt probe, a missing original check
   after binding and a handler marker on a plain pass. A failure
   stops this attempt. Keep the failed trial and unread count.
   Report any lookup separately from any error-type change.

The public API cannot rule out a protected custom metatable
deliberately presenting the default. Do not inspect hidden objects,
remove protection or modify the shared default. Treat the evidence
as agreement on visible table behavior on these six inputs only.
