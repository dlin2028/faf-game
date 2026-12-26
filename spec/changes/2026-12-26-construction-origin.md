# URL0001 construction origin

The generated commander uses a point inside its body as the origin for two construction helpers. The change raises slot 0 and measures its direct children from that new point. The torso, collar and turret keep the F3 stationary beam placement. The walking clip keeps its authored poses while expressing the hip and torso translations relative to the new origin.

## Evidence

The published URL0001 selector contracts include a position read on numeric slot 0. The construction controller uses `Torso`, `Left_Turret` and numeric slot 0. These calls suggest a common body origin. They cannot establish which call places a helper.

In [T30 primary](../reference/fixtures/T30/primary.tsv), seven stationary construction cases provide a commander, a building and the first states of URA0001O and URA0002O. Each helper appears one tick after the commander's construction start observation. The empty mount reproduces the reference. The unshifted generated body changes only the two helpers' Y coordinates in these cases. Turning the commander changes their headings while the horizontal placement stays fixed for a given site. This makes one adjustment to the common vertical datum a testable design.

[T30 level](../reference/fixtures/T30/level.tsv) provides a comparison to F3 at ground heights 16 and 0. The measurements are the helpers' first public world positions. A change in body height does not reach the published helper heights one for one.

| Helper | F3 at ground 0 | Reference at ground 0 | F3 at ground 16 | Reference at ground 16 |
| --- | ---: | ---: | ---: | ---: |
| URA0001O | 0.128496468 | 1.43153679 | 16.1284962 | 17.4315376 |
| URA0002O | 0.150996476 | 1.45403671 | 16.1509972 | 17.4540367 |

## Height and rounding

The observed change in first published height is about 0.985 times the applied body displacement. The two low-ground rows show how that estimate relates to the chosen 1.32288 world-unit body height. Round the decimal observations to binary32. Let `f` round to binary32 and `s = f(0.16)`. The F3 displacement is `f(f(-0.0000036 / 0.16) × s)`. The new displacement is `f(f(1.32288 / 0.16) × s)`. Subtracting gives 1.3228835104689551 world units. Dividing the observed changes by this displacement gives about 0.985 for both helpers. Conversely, adding each observed change divided by 0.985 to the F3 displacement gives 1.3228799793 and 1.3228798886. Both round to 1.32288 at six significant digits.

The test uses a simple arithmetic model of the first observation. It expresses the two nominal height increments at a zero body offset, 0.1285 and 0.151, as 0.1 plus 1.5 percent of the distance remaining to 2 and 3.5. For ground height `h`, body displacement `b` and the corresponding number `t`, evaluate the following with binary32 rounding after each operation.

```
start = (h + b) + 0.1
published = start + 0.015 × ((h + t) − start)
```

This model predicts the stationary reference heights at both ground levels and the unshifted control at height 16. At ground 0 it predicts each F3 control one binary32 step too low, a difference of 2 to the power of −26. The test records both residuals. This arithmetic is one explanation for the observations. It does not identify an internal motion law. The provider contains only the fixed body height and geometry.

## Rebase the authored rig

In `generators/model/rig.mjs`, store Y = `f(1.32288 / 0.16)` on the root. The stored model-space value is 8.267999649047852. X and Z remain zero. Use the existing F3 rest position of each direct child, including the previous root correction. Subtract the new root height from that rest position and round once to binary32. Add the stored child translation back to the stored root before computing the two pitched inverse bind matrices. Using the unrounded child position here can change an inverse bind entry.

Slots 1, 2, 3, 8, 11, 18 and 19 are direct children in the full model. The two hip translations become −2.1492714881896973. The torso translation becomes −0.9805217385292053. All other local displacements, orientations, parent links, vertex bindings, vertices and indices retain their F3 values. The maximum direct-child height change after recomposition is below 0.00000009 model units. At the sampled unit elevations, the two hip and torso origins retain their binary32 heights. Decorative slot 18 can round one step differently.

The existing gait generator reads the local translations of the two hips and torso. As a result the corresponding Y values in `url0001_awalk02.sca` change at all 21 frames. The largest recomposed difference among those 63 keys is below 0.00000027 model units. Every other animation byte, including timing and rotations, stays unchanged. The ground-contact test now starts from the actual root pose. The historical single-socket control uses its original zero base and original torso height.

## Checks and scope

Run `node --test tests/models.test.mjs`. Both generated detail levels preserve all nine T09 stationary poses and the exact F3 predictions for every one of the 176 active T27 measurements. This retains F3's 35 nonmatching observations. The four moving T09 poses still reject the fixed prediction. T30 idle produces no helper samples. The T30 travel case has prior movement and a different published outcome when the generated walk is used. It contributes no stationary calibration.

The following three files change relative to F3. The hashes identify the emitted files for separate gameplay checks.

| File under `units/url0001` | SHA-256 |
| --- | --- |
| `url0001_lod0.scm` | `660e7514721a33c96e9521edcfdf668e40c0d68f84775d15bdf6b8cc7e22d8f2` |
| `url0001_lod1.scm` | `6e21da4971d7d3e71708b00b2c83f5e613eff04c7a792a9711d0ead3eb56d8fa` |
| `url0001_awalk02.sca` | `90338130fa5ea567d72fcceeddfd670579f4f1deeb3504a3f66ce5c30997e2a1` |

Native agreement outside the observed starts, other effects of using slot 0, and movement require separate evidence.
