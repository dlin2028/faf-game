# Sim-31 · Attachment and launch controls

## Inputs and boundaries

Start from the [sim-30 description](../forms/sim-30/edition.json).
Use the generated trial layouts below. Their inputs are our independent
controls and measured world behavior of ordinary gameplay objects.
Keep the [FAF 3840 scope](../GOAL.md) and [observation rules](../reference/rights.md).
Do not inspect the original artwork, poses or control data. Do not add
game code, overrides, replay handling or a rule depending on a particular
actor handle, tick, placement, field, heading, recording or opponent.

Limit the change to six measured level-zero meshes. Keep the lower
detail versions, all authored clips and the unmodified art definitions.
In particular, changing the rest placement of a control must not
rewrite the deployed mesh geometry or earlier animation samples.
The control names and indices at lower detail remain the same prefix.
The trials measured only the highest detail. Test visible transitions
separately before making a rendering claim.

## Control frames

Use the existing model coordinate axes. Store rotations as WXYZ.
Round each local component once to binary32. The exact constants below
use d = 2⁻²⁴. For a pitch-only rotation (w,x,0,0) use
θ = 2 atan2(x,w) for the inverse bind, in radians. Use the rounded
components in that calculation. For a control with local vector
(x,y,z), parent rest vector (u,v,r) and parent pitch a, the new rest
position is (u+x, v+y cos(a)−z sin(a), r+y sin(a)+z cos(a)).
Use the sum a+θ for its rest pitch. The root's parent has zero
translation and pitch. Do not renormalize an encoded rotation.

| Actor | Selected design | Changes |
| --- | --- | --- |
| UEA0001 | [C32](../reference/fixtures/T75/recipes.md) | Set root rotation to (1−d, √2 d, 0, 0). Recompute the two rest frames in order. |
| XSB2301 | [C32](../reference/fixtures/T75/recipes.md) | For slots 1, 3, 4 respectively use local vectors (0, .925, −.000008), (.33830997, .154987, .06184562), (.0390701, 0, .30164474), divided by .06. Use rotations (1−d,0), (1,−d) and (1,d) with zero Y and Z. Recompute all five rest frames. |
| URB0304 | [P4](../reference/fixtures/T77/alternative.md) | Apply [the left supports](../reference/fixtures/T77/supports.md) to slots 2 and 3 and the new right support to 4. Use the six P4 offsets at scale .07. Slots 25 through 30 have parents 4, 2, 4, 2, 4 and 3 respectively. Keep all rotations. |
| UEB0304 | [S02](../reference/fixtures/T78/stationary.md) | Set root translation to (.000017,.17475,0) divided by .07. Rotate the root by (√½,−√½,0,0). Compensate its direct children. |
| XRB2308 | [S06](../reference/fixtures/T78/stationary.md) | Keep the root translation and use rotation (1−d,d,0,0). Compensate its direct children. |
| URB4201 | [S09](../reference/fixtures/T78/stationary.md) | Set slot 1 translation to (0,1.2761173,0) divided by .1 and rotation to (1−d,d,0,0). Put slot 3 at its parent origin with its existing rotation. |

To compensate a direct child of UEB0304 or XRB2308, start with
its previous rest position minus the revised root translation.
Apply the inverse root pitch and round once. Use (w,−x,0,0) from
the new root for the child's local rotation. Recompute the child's
rest frame. Keep the remaining descendants as authored.

## Acceptance

1. Reproduce the six high-detail inputs independently from the earlier
   edition. Require exact agreement with the selected candidate hashes.
   Require identical control names and order. Check the vertex and
   index blocks, artwork, unused slots, labels and clips byte for byte.
   Only the six designated URB0304 outlets may change parent.
2. Compare the complete private assembly with the previous FAF 3840
   package. Hold all 191 separately supplied inputs and all other
   independent files fixed. Keep sim-30 and the older sealed builds.
   Publish the new descriptions and hashes without including private
   inputs. Rebuild the new edition independently and verify the playable
   installation against its manifest.
3. On the four original [creation tests](../reference/fixtures/T06/runs.tsv)
   keep the original recording, scripts, order, field and registry.
   Verify the provider actually read every selected model on its assigned
   field. Check all five streams, report counts, warnings and the
   observed outcome through the last reader output. Compare original
   data, sim-30 and the sealed combined provider separately. Preserve
   every failed attempt. Require final4 to agree across the full
   comparison and no newly different update where sim-30 agreed. Record
   all changed values and the earliest remaining differences. Count
   outputs after beat 60 separately.
4. The [C32 reserve failures](../reference/fixtures/T75/findings.md) and
   [P4 oblique failures](../reference/fixtures/T77/findings.md) remain
   open even if all fixed checks improve. Keep the [stationary reserve
   trials](../reference/fixtures/T78/reserve.md) separate. Use an
   unmodified scfa-re recorder for a fresh local series. Keep that
   evidence independent of the experimental recorder and of genuine
   service verification.
