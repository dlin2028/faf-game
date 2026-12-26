# T17 · Fresh bearings

Freeze the UEF assembly in [its design note](../../../changes/2026-12-26-uef.md) before these measurements. The six [T13](../T13/README.md) placements are now calibration inputs. Keep this suite separate from those and use the complete installed provider. The approved isolated UEF model that passed those six cases has SHA-256 `2869ff95e6a35398cc278f7d164008c0301bbd413ddd1d250192815d19fb9c0d`.

Keep the [T11](../T11/README.md) attack1 scenario, positions, headings, start conditions, stop and orders. For each row of [targets.tsv](targets.tsv) replace only the target's X and Z coordinates, leaving its Y at 16. As in T13 use the prefix without the faction suffix as the action for folders, script paths and scenario title. These stations include reverse and side shots, different quadrant combinations and fractional coordinates. None changes a unit, model or firing rule.

Run the reference live and read back the exact recording with both providers. Verify the reference live and replay state through 110, coverage of the registered scene, identity of each recording, and the same script, save and terrain on both sides. Compare native states, army-0 view packets and entries, and the scheduled checks at 0, 50 and 100. Record the earliest difference in each stream. Count creations in the attacker entity range, then compare health over the same interval using a separate reader focused on the target. Report the first differing reduction or timing if known. Match every reported beat even if the native reader returns zero. Do not count a non-firing case as a successful projectile test.

Use the results for verification. Keep any subsequent recalibration separately labeled and reserve new independent trials before claiming general agreement.
