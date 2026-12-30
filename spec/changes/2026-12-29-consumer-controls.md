# Sim-98 · Weapon origins, target positions and opening controls

Start with sim-97. The first changes are the measured
[beam and projectile paths](2026-12-29-aim-consumers.md),
[attack targets](2026-12-29-ground-targets.md) and
[UES0401 opening](2026-12-29-dive-controls.md).
Keep all artwork independent. Use the existing renderer, controllers,
interpolation and action masks.

## Bind transforms

The T428 and T429 diagnostic models identify the local poses
needed for the simulation. They leave old inverse bind values in
the two independent models. Their bytes fail installation verification
on UXL0021 slot 0 and XSL0402 slot 15. Do not use those files in
an installation.

Keep the same vertex records, indices, primitive recipe, palette
indices and names. For UXL0021 preserve the resolved root label
UEL0103, scale `3dc28f5c` and slots 0, 1, 2, 3 as a chain. For
XSL0402 preserve scale `3dcccccd` and 15 direct children of root.
Use the signed V2 local values for its root and Muzzle 15.
For all other XSL0402 children retain the old local transform with
identity for an absent rotation.

Compose each bind transform in slot order. For the root use its
local XYZ and WXYZ. For a child rotate local XYZ by the normalized
parent bind rotation and add the parent position. Multiply parent
bind WXYZ by local WXYZ to get the child bind rotation. Form each
inverse from that position and the normalized bind rotation, using
the ordinary linked model encoding. Keep the original signed local
values for the animation and simulation inputs. Do not change
the independently authored surface. Reject a missing parent,
wrong path, label, count, changed local value or inconsistent
inverse. Both form encoders must agree and the installed inventory
verifier must check every joint. Repeat the ordinary and probe
tests with the final bind frames.

## Rotation signs

For UES0401 the first transition of group 186 B03 and group
187 Back_Panel has a negative quaternion dot product. Reconstruct
the two channels exactly from T430. As in sim-97, approve only an
exact SHA-256 match over seven little-endian binary32 values
per frame in playback order. Reject a changed signed sample, an
absent track and all unapproved sign reversals. Keep previous
edition checks and prove rejection with single-component mutations.

## Additional consumers observed during the stock runs

| Case | Input | Verification |
| --- | --- | --- |
| S37 | [XSL0205 death](2026-12-29-sink-timer.md) | Three signed tracks before the saved turret pitch |
| S50 | [URA0401 takeoff](2026-12-29-departure-impact.md) | Six parent and child pairs, tested against the two-track intervention |
| S51 | [URA0302 water point](2026-12-29-trailing-point.md) | Slot 4 under the corrected sim-97 root |
| S54 | [URS0201 transition](2026-12-29-cannon-transform.md) | Fractional phase on the preceding skin at the two cannon origins |
| S30 | [UAL0303 clamp](2026-12-29-fold-at-rest.md) | Held fold before death, including the initial frame |

For group 198 the signed sequences on slots 3 and 4 have a
negative quaternion dot at frame 22. Apply the same whole-track
digest test to `Lug3` and `Lug4` using the [T434 inputs](../reference/fixtures/T434/ura0401-198-timer-inputs.tsv).
Do not generalize this exception to other tracks or editions.

Record the source slot, parent, phase and consumer separately from
the generated track index. The original and independent designs
can give a track different ordinals. Preserve simulation slot
resolution and the earlier generated track order. Check the
current and preceding bodies when the call site depends on
controller order. Report selected reads separately from unselected
siblings and hypothetical threshold changes.
