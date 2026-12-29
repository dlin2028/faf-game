# T374 · Isolating a missed simulation consumer

In T371 use the two URS0303 jobs from water seed 3840. In the
observed-chain intervention their scripted events agree. Both first
differ in completed state 14. The only unequal entry at that tick
is lane e, entity 5ff00000. Treat this as an ordinary failure,
including when all sampled poses match.

The neutral missile-redirection sphere follows slot 20, parent 1,
parent 0. This is the first muzzle on the first rack. Attribution
of entity 5ff00000 to that sphere is an inference from the
[screened behavior and lifetime](../../spec/reference/fixtures/T371/redirect.md).
It appears with the vessel at 5 and disappears at 205. The experiment
did not directly observe the engine attachment or final sphere pose.
The actor's numeric position wrapper does not see this attachment.
Check the consumer independently through entries 5 through 205.
Avoid treating any other use of the same digest as the same actor.

Isolate the URS0303 recording pair by ID. Use just one independent
generated action over sim-92. Pin the old and complete versions of
group 284 by digest and confirm equal duration and frame count.
The fixed replacement channels are the observed slots 0, 3, 4, 5,
8, 9, 15, 31, 33. Vary slot 1 and slot 20 independently in a
two-by-two test. Use the complete file as a fifth check. When a
channel is off, retain its sim-92 binding or absence. Preserve
generated channel ordering and every signed numeric sample.
Confirm the no-change and full endpoints by exact bytes.

Run the ordinary and observed case for each arm through the
standard harness. Compare streams, ordered events, probe neutrality
and scheduled reports. Require the nominated consumer to be the
first differing entry for a reproduced failure. Report unexpected
changes and surviving interventions separately. A passing subset
has scope only for these commands and the observed variant.

Generate T371_CASES with `node tools/differential/main.mjs plan --family water371 --out T371_CASES`.
Use `node tools/differential/redirect.mjs --kit BASE --pin SHA --source CONTENT --cases T371_CASES --work T371_WORK --bin TOOLS --out NEW_DIR`.
CONTENT is a directory of independently generated provider data
containing the complete measured version. Do not use reference assets.
Compare `comparison.json` to [the five measured arms](../../spec/reference/fixtures/T374/redirect.tsv).
Only the two arms with both 1 and 20 matched. Each other arm differed
in 382 entries across two runs and eight scheduled checks. On unchanged
sim-92 the first unequal entry at 14 was 50000001. The 5ff00000
criterion is specific to the isolated interventions.
