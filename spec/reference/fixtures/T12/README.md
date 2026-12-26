# Additional UEF comparisons

The two [additional cases](spec.md) show that sim-3 differs even when the engine keeps both commanders' horizontal positions and headings fixed. In both, the full replacement matched the replay with only the UEF folder replaced. Each case used a fresh reference recording, then the same recorded stream for every replay of that case. The first two public projectile positions and orientations are in [frames.tsv](frames.tsv). The [T11 column definitions](../T11/findings.md) apply.

| Measured case | First update difference | First two loss beats on reference | First two loss beats on sim-3 | Checks at 50 and 100 |
| --- | ---: | --- | --- | --- |
| Target at 128, 16, 132 | 32 | 35 and 45 | 36 and 46 | Both differ |
| Target at 134, 16, 134 | 34 | 38 and 48 | 38 and 48 | Both agree |

In the oblique case the shooter still faced +Z at both observed shots. The first projectile heading was 0.456750184 radians on the reference and 0.377128154 on sim-3. The third visible loss occurs eleven beats after the second, so extrapolating an exact ten-beat cycle beyond the first pair would fail this case.

Rebuild the two additional inputs with [the T11 procedure](../T11/README.md). The [per-beat comparison rows](samples.tsv) cover the reference's live interval. Run `node --test spec/reference/fixtures/T12/facts.test.mjs` from the repository root to verify the archived tables offline.
