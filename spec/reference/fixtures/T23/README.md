# T23 · Late match inputs and verification coverage

Use the ten privately retained AI games on generated terrain as the source
of requests. The order is three Atlas matches followed by the Relay
two- through eight-player matches. Case numbers here have three decimal
digits and are local to T23. Keep the exact match options and provider
manifest identity with the measurements.

## Reader and live game

Verify the recording SHA-256 and scenario for each run. Compare the
server's last live beat with the reader prefix starting at zero. At each
beat require the same unfocused state, and at multiples of 50 additionally
require the scheduled check. Independently scan the recording for its
verification commands. Count absent, unexpected, repeated and unequal
reports, preserving order and the number of Advance commands at the time
of each report. A matching live interval cannot excuse a missing report.
A report outside the measured interval remains visible. Keep the strict
trial acceptance criteria and the reader end status unchanged.

Tally warnings separately for each process and each run. Attribute a
failing operation to a model only after a positive request or explicit
selector trace. Keep distinct warnings for rejected orders, script errors,
binding errors, model requests, initialization and AI. A warning does
not by itself establish a desync or its cause.

## Providers

Use the ordinary reader and the [T16 observer](../T16/README.md) with
matching replay, engine, field, registry, focus and output checks. Treat a
reference run on these recordings as a control. Its match may diverge
before the relevant request. Require a unique positive data operation
in the reference tracing before adding any model or clip. For a missed
reference operation an isolated control on a separate T06 field may
issue the already observed operation. Record any control intervention,
its success, baseline absence and effect on state. Keep these results
separate from the ordinary replay and natural consumer counts.

* Add each newly supported version 5 SCM to `models-extra.tsv`. Include
  the normalized path, winning provider, positive run ID and number of
  slots. Use the same constraints as the base model limits table.
* Add each newly observed version 5 SCA to `animation-timing.tsv`.
  Preserve the positive frame count and the exact finite float32 duration
  from the permitted fixed fields. Reject a duplicate in earlier inputs.
* Resolve each named operation against the same model. Follow T16 for
  attribution and the T06 positive and negative control. Bind only a
  measured hit in `model-queries.tsv`, preserving misses, collisions,
  unmeasured names and unsupported operations separately. Never synthesize
  a slot for an unobserved selector.
* Generate the new models using the project's own shape and part rules.
  Generate new motion over the measured time interval. No model data,
  vertex, image, animation keys, bind data, raw log or recording may
  enter the implementation handoff.

Validate that the old provider reproduces the failure, then repeat the
reported cases on the new package. Compare startup, checks, completion,
reports, warnings and actual operations separately. For game evolution,
run fresh server and reader pairs with the original settings. Do not
assume corrected inputs will preserve a previous build's results.
