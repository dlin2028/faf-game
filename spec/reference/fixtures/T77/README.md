# Projectile behavior at a land-based launcher

## Question

The third [creation recording](../T06/runs.tsv) has 18 affected
projectile updates at different times. Each public launcher handle
matched the URB0304 actor. Replacing that actor's generated model
alone in the [file test](../T76/controls.md) reproduced the 740
different projectile updates through beat 60. Can an independent
set of launch controls remove those differences?

## Observation

1. Keep the private reference read-only. Use the [T76](../T76/controls.md)
   protocol, on final3 alone. Compare the clean reference to an overlay
   with just the sim-30 URB0304 model, then check a second time with
   the other generated inputs. Retain the single stored report at 0 and
   both measured checks at 0 and 50 as distinct observations.
2. In an independent script attached to the authored test field,
   identify the launcher and the affected projectiles by the previously
   witnessed decimal text IDs. At one tick after the first changed
   update sample the newly launched pair. Recheck them at 50. Resolve
   each projectile's real launcher. Record the public position of the
   projectile, its WXYZ orientation and the public position, orientation
   and uniform scale of the launcher. Record any missing fields or
   expired objects. Round decimal text to nine significant figures.
   Use only world-space queries on distinct gameplay entities. Never
   request a bone position or look up an unobserved slot on an original
   model. Do not open original artwork, animations or model records.
3. Repeat the observed pass without the logger. Require identical state,
   army view, entry, check and blueprint streams, confirmation of the
   model provider and no new script faults. Changes to any of these
   invalidate the observation. Reconcile the actual ticks for all
   pairs, including the skipped identifier between 14 and 16. Do not
   infer births from a contiguous numeric range.
4. If projectile positions differ, test for a fixed displacement in
   the launcher's local coordinate system over repeated emissions.
   Identify the responsible authored controls by deliberately separating
   the six generated control locations used by the measured position
   queries. Use synthetic input on the generated model only. Record the
   controls' actual responses. A repeated effect without an individual
   response is insufficient to assign a launcher. Keep geometry, names,
   parent indices, vertices and existing movement unchanged. Do not
   alter the tick order or replay.
5. A design must match **every** affected entry with the isolated
   substitution and preserve every unaffected entry. Compare all states,
   views, checks and later samples, even on a zero exit. Verify the
   converse in the full provider and use a new independent placement
   before inferring wider coverage. Preserve failed attempts. Keep
   any conclusions local to the tested behavior and placement.
