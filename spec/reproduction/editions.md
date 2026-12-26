# Keep the first build reproducible

The first combined reconstruction received a brief with `forms/current.txt` set to sim-24. Its [report](REPORT.md) and [output table](sim-24.tsv) remain unchanged. The original assessor stored the writer before adding an explicit edition option. That file's SHA-256 was `314e0977ecfae2b788c15ce56a6b474d3bb1636b279d18d6bfe76b8ba60741f5`.

For later checks support the original three arguments, followed optionally by `--edition sim-24`. With no override take the current design edition declared in the brief. An override must be a canonical `sim-N` label from 24 through the current edition inclusive. Read the selected cumulative table only. Reject traversal, unknown options, trailing arguments, empty values, noncanonical numbers, a missing change table or a change of family counts. Preserve every other input, including the map and paint programs. Apply the same [assembly rules](contract.md), exact staged checks and publication conditions to either selection.

The assessor's [native pair test](native.md) is pinned to sim-24. Only output from that exact design set may be used for it. A change accepted by the independent encoder is different from an independently reviewed design or another native test. Compare the current generated files to the corresponding release manifest separately. Never update an earlier result table in place.
