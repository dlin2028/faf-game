# L20 · Native API arguments before joining a private lobby

[L19](../L19/findings.md) reached a mismatch in the number of arguments. Inspect the public engine binding in `src/moho/net/MatchLobby.cpp` to decide whether the difference has an unambiguous, lossless interpretation for this local test.

## Measurement

Use a private test build from the pinned public scfa-re sources with the [empty development folder](../L19/loose.md). Leave the original game and every installation unchanged. Use only the same private target, supplied data, synthetic lobby title Trial and the host and guest aliases from the earlier control. Use a separate fresh directory for each process. Recheck binaries before and after. Do not enable any network translation, set any compatibility or version flag or change an ordinary decision.

At the first host binding entry, before the argument-count check, record only the argument count, whether the second value is a string, and its exact equality to the known synthetic title and aliases. Never emit string contents. For unexpected input stop after the original diagnostic. Preserve the original error in the measurement arm.

## Follow-up if the extra value is exactly the title

Scope the test to the exact expected title and fresh local host. Retain the title on the local lobby for the duration of the call and invoke the engine's existing zero-parameter host method with the original receiver. Do not change the title the application advertises. Preserve all other validation, including the receiver type check and normal script decisions. Use an isolated control with the option absent. Advance to a guest only if the ordinary host takes an identity, runs Hosting without failure and binds loopback. Record any failure before processing another request.

At the guest binding, record only count, types and equality of the address to that of the test host. Preserve normal behavior. An unexpected form stops this arm. A new translation needs its own specification and evidence. Use the [same privacy and shutdown checks](../L19/README.md). Do not ready either side or launch. Success at this stage is API compatibility on the private base-data control only.
