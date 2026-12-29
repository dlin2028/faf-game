# T373 · Final 26 waterline actors

Use [T371](../T371/requirement.md) at seed 3840 and offset 19. Include
all 26 actors. In addition to action differences, an actor may have
only a rest discrepancy, or may read several actions. Separate these
from bindings on a specific action. In particular XAC0101 has a
positive model read with no measured death action in this scenario.

Apply anchors.tsv to generated LOD 0 only. Verify selector, source
parent, old XYZ WXYZ and measured model path, scale and count.
Use the supplied new parent and local XYZ WXYZ, including signed
zero. Recalculate the compound frame and inverse binding in numeric
order. Retain the existing surface. Do not infer action samples for
actors without a measured action. Preserve mounts for retained models.

Compare original, differing roots alone, observed channels plus
measured model rests, and complete action changes plus those rests.
Keep the actions of an exact control unchanged unless a specific
consumer or missing path requires a separate experiment. Report
cases where the complete set has no benefit over the sampled routes.
Retain all absent callbacks separately. Verify differences with the
ordinary case before using them as evidence of a desync.
