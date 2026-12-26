# T12. Additional stationary UEF attacks

Use [T11](../T11/T11.md) and its verification requirements. Keep the UEF mirror, human ownership, seed, script timing, shooter position (128, 16, 120), target hold fire and initial headings exactly as in attack1.

| Case | Target after Warp | Horizontal separation |
| --- | --- | --- |
| short1 | (128, 16, 132) | 12 |
| oblique1 | (134, 16, 134) | square root of 232 |

Check the target's position and health on both providers through beat 110. Verify that neither unit walks. Allow a shooter to turn while it aims. Report the actual headings at the order and the first two observations of firing. Keep the first two public projectile world observations, launch and deletion beats, hit times and native checks. As in T11, require identical replay diagnostics with and without the separate measurement callbacks. Report any unobserved shot or health loss explicitly.

A private development overlay may supply a directory at the virtual path `/units/uel0001` before the reference archives. Check that the VFS actually reads its LOD0 model. Compare its replay against both the unchanged reference and the same recorded sim-3 control using the same launch and focus. A wrong path or absent read is an invalid trial. Do not inspect that model or the installed assets.
