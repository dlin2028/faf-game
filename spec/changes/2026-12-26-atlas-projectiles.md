# Albatross Cut projectile models

Use the five surfaced paths in [T40](../reference/fixtures/T40/models-extra.tsv) after T23 in the measured model contract. The basename of the request can point to a different path. Keep the original script identifiers and let the existing provider resolve them. Add no aliases, new effects or projectile rules.

## New mechanical design

Use the provider's compact octagonal rocket for each new path. Absolute dimensions below are unit-envelope fractions in its model coordinate system. Use one identity root with all vertices attached. Body radius is 0.085 and half length is 0.386. Keep the stepped two-color casing tapering to the front, rear luminous exhaust and two permanent lateral blades. Keep the optional short vertical vanes on the existing path seed rule. The original art and dimensions are unknown.

For the two separate deployed models, add four narrow deployment petals at quarter turns around positive Z. Let r be the radial unit direction in the XY plane. A petal runs from radius 0.073 at Z −0.12 to radius 0.23 at Z 0.13. Use taper 0.54, width 0.036 and thickness 0.023. Use paint for the petals and add a light cap with radius 0.014 at each outer endpoint. These parts are rigid. An actual SetMesh operation changes the appearance. Do not invent animation, gameplay timing, extra projectile metadata or a new selector.

## Verification

Independently check model headers, one root per file, mesh bounds and readable triangles. Require deployed models to have additional geometry on both transverse axes and compare each with its corresponding packed model. Preserve all pre-existing files and earlier controls. Repeat the T40 trials and A11 replay on an isolated overlay of the five generated files on sim-11. Confirm actual model reads and collect every changed or missing sample and warning. Test the integrated build and play the scenario again. A matching isolated lookup verifies a dependency only.
