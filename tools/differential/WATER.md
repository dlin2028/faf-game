# T370, T371 and T373 · Seeded waterline tests

## Reproduce the recorded jobs

Use `node tools/differential/main.mjs plan --family water370 --out CASES`.
Repeat with `water371` and `water373` in fresh directories. These fixed
families take their order from [T374 windows](../../spec/reference/fixtures/T374/windows.tsv).
They preserve the original 6, 13 and 26 pairs at generation seed 3840,
including the URS0303 pair in the second window. Use these families for
the offset instructions in the original T371 and T373 experiments.

The original ranking treated the no-read marker `-` as a positive file
read. On the sim-92 screen this promoted 60 action gaps on 25 actors
to the observed list. Only 13 gaps on 7 actors had a positive path
witness. New plans require that witness even if the group has a read.
This moves 20 offsets, exchanging XAC0101 and XES0307 across the last
two windows. All 90 script digests still agree by actor and condition.

## Generate new variations

Use `node tools/differential/main.mjs plan --family water --seed 3840 --batches 6 --kit KIT --pin MANIFEST --out CASES`.
Use the T305 reference and candidate commands for the resulting jobs.
The unsigned 32-bit generation seed varies the scenario. The T305 native
match seed remains 9821 on each side. Repeating a slice with the same
inputs and `--offset` must preserve earlier identities.

Screen all 675 registrations. Schedule each of the 42 mobile naval IDs
with a resolved model, plus DRL0204, UAL0106 and DEL0204 as transport
riders observed in the T360 waterline investigations. Retain other
registrations as outside this exercise. Join control parents by resolved
model and scale. Verify the root, count and all parent indices. Keep
underwater and surface layers distinct. Prioritize the new T360
failures, then read actions with differing channel paths, then other
structural leads. Use a seeded permutation to break ties. An actor
without a known mismatch is still eligible.

Each batch isolates one actor and comprises an ordinary and an
observed case. The identifier includes the actor, seed and condition.
Use T315 observation routines. Leave its original fixed cases intact.

- For a rider use a URA0104 on the T305 flat field at (112,25,108),
  rider (112,16,112). Spawn at 5, load at 10, fly at 100 and kill the
  carrier over water at a seeded tick from 222 through 261. Vary the
  horizontal destination and keep Z 204. Record actual attachment,
  cargo count at kill, layer, terrain and detachment. A missed load
  cannot substantiate a rider death. Keep the 430 cap.
- For a naval actor spawn at 5 on the T348 beach with identity or a
  seeded cardinal heading. Use X from 80 through 176 and Z 156, 164,
  176 or 192. These positions vary depth while leaving space for the
  hull. Record terrain and layer after placement. Kill at a seeded
  tick from 10 through 25 and allow 450 ticks total. Do not force a
  death variant, animation time, random value, floor or final state.
- For both, record the first observed removal, or survival before
  the cap. Compare every live state, check, view, ordered entry and
  marker. Preserve tail lengths separately. A probe must preserve
  the common inputs and live streams on each side. Compare the
  ordered helper calls, numeric reads and queried ancestor chains,
  actual returned coordinates, body pose, observed death clock,
  offset and callback sequence. Test the waterline only when the
  read and offset agree in identity and order. Keep missing samples
  and unavailable phases separate. Helper counts cover the observed
  functions only. A change in sign of depth alone does not prove a
  random draw or a different match result.

Preserve a failing actor and seed alongside the pinned selection and
its batch offset. For a confirmed effect, compare a single generated
intervention and an intact ordinary replay. Validate ordering and
sensitivity by changing one consumer sample and one activation time.
Record cases that never reach a sinking callback as unobserved for
that operation.
