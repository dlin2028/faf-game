# T69 · Delivery of checks in a closed standalone game

## Question

Why do some closed recordings fail the strict scheduled report test while the live and playback simulations agree? Find a remedy for future same-build games. Keep every T52 and T60 receipt, command and verdict unchanged. The observation unit is one native producer and its own closed recording and reader on sim-26. Treat the 54 T52 fields and 12 selected T60 repeats as distinct cohorts.

## Observations and hypotheses

For each game let E be the last live server beat, Q the greatest multiple of 50 at or before E, and N the total number of unit advances in the closed file. Number the first state zero. For each original report retain its beat B, digest, source and number A of prior advances. Distinguish A, producer beat, published result beat and reader beat. Compute report lag as A minus B. Test the following hypotheses separately.

1. **Incorrect comparison interval.** Check producer and reader rows directly. A missing report must have a corresponding live digest. An extra must have no live digest. If the server already owns a live digest at that extra beat, reconsider classification. Keep post-result reader rows separate.
2. **Loss after generation.** Compare actual command bytes to the live schedule. If a required report is absent while the live and reader check agree, trace the path from check calculation to durable command. Determine whether producer termination can close that path before delivery. A missing check earlier than the final scheduled beat contradicts a simple late-final-report explanation.
3. **Run-ahead after result.** Test whether additional reports name the next scheduled beat after E and require sufficient advances. Determine when the simulation can generate them and whether they match reader shutdown digests where available. A later report with no possible producing beat or a differing digest requires a separate explanation. Extra advances alone do not imply extra reports.
4. **Command lead fixes delivery.** Compare every original and repeat pair by identity and exact report placement. A single same-build failure at 25 ms falsifies sufficiency of that setting. Test whether a longer fixed wait can simultaneously prevent losses and extra reports across possible schedules. Distinguish constants in source from elapsed time observed in receipts.
5. **Explicit producer completion.** Trace supported launch options and the order of publication, delivery, stop and close. A useful fix must wait for all real checks of the live interval and keep post-result check generation or delivery out of the recorded stream. Try to falsify it with the final check exactly at E, one beat before or after E, close before pending delivery, multiple outstanding commands and out-of-order, duplicate, absent or invalid reports. A remedy that accepts any such invalid recording fails.

## Method and limits

Read the public source for the pinned engine, the project protocol and retained standalone results. Verify tool and file identities before trusting any command stream. Reconcile screened counts against original receipts. Record report positions, live and shutdown comparisons, and strict, outcome and boundary verdicts separately. Preserve warnings and failures. Keep raw inputs, binary outputs, host paths and personal data private. Publish only screened evidence, source locations, reproduction steps and tests.

Prefer supported operations where they can guarantee the rule. For any engine change, specify the precise integration point, state, ordering, liveness, failure path, test cases and effect on tool identities. Exercise proposed logic independently if no approved native build is available. Distinguish source reasoning, trace tests and actual unchanged-binary runs. A model cannot certify a native engine fix.

## Acceptance

The existing T52 strict standard remains in force. Preserve exact tools, provider, roster, seed, command lead per attempt, launch flags, recording integrity, complete unit advances, first source selection, all states, every scheduled report including startup, exact values, prior advance window, closure, warnings, access and registry, per-army outcomes and game end. Reject a missing, late, duplicate, invalid or additional command. Reader shutdown never extends the live interval. Do not create checksums, edit recordings, splice attempts, replace failures, alter simulation or lower verification requirements.

Do all new work in the isolated T69 lab. No original game or external data, network, installation, desktop, shared source edits or new builds are needed to diagnose prior receipts. Any further native observation is limited to a single low-priority offline headless process on project data. A future corrected engine needs its own pinned series and independent review.
