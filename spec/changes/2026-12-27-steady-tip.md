# Keep the fourth XES0307 firing point steady as the hull coasts

Start with the [sim-36 crossbar](2026-12-27-crossbar.md). Sim-37
changes one terminal. Keep sim-32 as the default and preserve earlier
editions and their launchers. The only runtime change is in the
level-zero XES0307 mesh.

## Reproduce the fault

Use the [T83 observations](../reference/fixtures/T83/flight-observations.tsv)
at fixed tick 50. Compose slot 18 as in [the beam test](../../tests/beam-controls.test.mjs).
The hull and fourth point both have X between 32 and 64 world units,
where adjacent binary32 values differ by 2⁻¹⁸. Translate the hull by
one such step in either direction without changing its rotation.

On sim-36, the support at 16 travels exactly one step but its child at
18 moves by zero or two. The last addition lies exactly halfway between
two representable X positions. Rounding to even selects a different
relative offset depending on the last bit of hull X.

The installed sim-36 model shows the same behavior on final1. Take
the [ordinary comparison](../reference/fixtures/T114/method.md) and a
separate observation of the generated ship and its four disabled beams.
Keep all common entries and checks identical across both reads. At
ticks 50 through 56 the heading stays fixed. In units of 2⁻¹⁸ the
fourth point's X minus hull X takes the following values.

| Tick | 50 | 51 | 52 | 53 | 54 | 55 | 56 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hull X low bit | 0 | 1 | 1 | 0 | 1 | 1 | 1 |
| Sim-36 | −1037156 | −1037155 | −1037155 | −1037156 | −1037155 | −1037155 | −1037155 |

The other three offsets stay at 463867, 444975 and −1018053.

## Fixed geometry

Use one binary32 XYZ vector for the local translation from slot 16 to
slot 18 in model units. Copy the old rotations, indices, parents and
all other controls. Recompute the neutral position and inverse bind
[as before](2026-12-27-crossbar.md#construction).

| X | Y | Z |
| ---: | ---: | ---: |
| −1.2191475629806519 | 2.7235751152038574 | 6.96213436126709 |

To reconstruct the change, measure displacements in steps of 2⁻²³
model units from sim-36. Within 512 steps per axis test integral X,
even Y and multiples of four on Z. Minimize the sum of squared step
counts. Preserve the 108 design position components at fixed, near
and east on ticks 8, 43 and 50. Require the fourth offset to stay at
−1037156 for either one-step hull translation and throughout the coast.
The unique minimum is (−33, 0, −4), squared length 1105. A bound of
34 steps per axis suffices to rule out a closer point. Use no west
readings, replay entries or checks to choose the displacement.

## Acceptance

* Keep 142 of 144 signed design direction components. Apply the same
  west limits as sim-36. The trial retained two complete west poses
  and the same maximum position and direction errors, 2⁻¹⁶ and 2⁻³⁵.
  West XYZ fell from 28 to 26 of 36. The fourth point's X missed by
  −2⁻¹⁹ at both 43 and 50. Keep that loss visible.
* Repeat T114 twice on the complete build. The substitution predicts
  895, 56, 103 and 0 live differences on final1 through final4. Against
  sim-36 restore the fourth beam `e 50000004` at 50–60 and separately
  at 61–71. Seven other values change in motion. Lose no previously
  matching entries. Check the additional final views separately.
* Repeat [active fire](../reproduction/sim-35.md#live-firing). Expect
  the same 88 hits, 9,240 damage, 2,619 events and five checks. Only
  the fourth beam may differ on the live entry stream. Keep both
  encoders, independent installation, verification and rejection tests.
* Offer historical, local and [native](2026-12-27-native-36.md)
  launchers with the same scripts and exclusive flags. Use fresh
  installations. Admit the corresponding identities for offline
  comparison. Keep the existing lobby and negotiation requirements.

| Predicted SHA-256 input | Digest |
| --- | --- |
| Ship | `9e4eec5cb337e0a9a1305fdc3a04c9fc2bd73a03dd72cf230d339afdf9d8d5e6` |
| Generated ledger | `65fc3e3220e0f83b9dea1709710c59958ad5180d6cd08f75821d3fe87e59d2eb` |
| Independent installation | `dbb43455181e55a13d50df5df11301d06c5c146a65cc155109b6bddee2d36d23` |
| Historical launcher | `6bbf01dca21b47e9eb730b3423bd7d3ca3797f3d212666bddc0a5d141bd52c05` |
| Local launcher | `2189ea272682bee184131064c77cb6ce24add60a02e87fec25025c55e0caae88` |
| Native launcher | `1aba6a648ca1a2579af08304deb02e79b7365ece8e6138bcb4bcd681e6e78596` |
