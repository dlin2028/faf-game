# UEL0303 left sleeve

[T32](../reference/fixtures/T32/findings.md) identifies an actual failed slider request and a hit on a separate isolated validity test. Add the positive binding from its model-queries table after the T26 observations. Require the same slot in the generated level-zero model. Preserve all prior hit and miss outcomes, the existing slot count and both aiming controls. The lookup identifies a name and slot. The following mounting and drawing choices are original.

## Moving assembly

On the two-armed UEL0303, attach the left sleeve at slot 20 to the left aiming pivot at 18. Use the left arm's X and Y and place the sleeve at 60 percent of the distance along Z from the pivot to the muzzle. In the current normalized coordinate system the pivot is (−0.383, 0.598, 0.04) and the tip is (−0.383, 0.598, 0.475). Compute their rest positions before computing parent-relative offsets. Make the left tip, slot 25, a child of the sleeve without changing its nominal endpoint. Apply the existing model size, rounding and inverse bind rules. Keep the other side unchanged.

Bind the left bore, front collar and luminous aperture to the sleeve. Keep the casing and sights rigid on the pivot. A native slider can now displace the moving assembly while the engine retains responsibility for rate, limits and timing. Leave the slot in its default pose until the rules apply motion. Never synthesize another selector based on symmetry.

## Acceptance

Check the parent edges, positive slot, unchanged endpoints, visible moving geometry, existing controls and all other models. Test the unedited sim-10 case 006 through the native reader and record its complete result, including any additional missing requests. Test again through fresh self-play and replay. A successful lookup or the disappearance of one named error does not establish trajectory, animation or synchronization equivalence. Retain any separate failure to cover a scheduled verification command.
