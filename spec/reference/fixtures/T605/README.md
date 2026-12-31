# T605 · Mobile construction

Generate `mobilePilot` and `mobileRest` separately or use
`node tools/differential/main.mjs plan --family mobileBuilders --out <fresh-folder>`.
Follow the [paired scenarios](../../../changes/2026-12-31-mobile-builders.md).
Use the standard reference run and compare the untouched native
recordings on the sim-118 installation. Reference captures stay private.
The [batch settings](reference-config.tsv) distinguish the ordinary
pilot and the remaining cases using verified private tool copies.
Mount and tool digests cover UTF-8 JSON.stringify of the ordered
manifest arrays in each [reference receipt](reference.tsv).

All eleven ordinary/probe pairs agree on live behavior within each
provider. The 22 comparisons match 7,942 states, 176 checks, 223,328
ordered entries and 166,256 markers, including 84,606 numeric point
observations. The 184 differing view rows and 4,270 differing entry
rows after the cap preclude strict shutdown agreement.

Every [product](products.tsv) reaches completion. Forty-two have
individual focused progress. At lane two of group seven the engineer
and its UEA0003 pod share focus on entity 10 from ticks 16 through 29.
The product completes at 30. Neither actor is credited for isolated
work. On these one-cell products the recorded centers are 0.5 beyond
the even integer order on both horizontal axes. XEL0209 building
UEB3101 is separate from the 45 eligible generator builders. Retain
the three prior cases and helper exclusions described in the spec.

Test with `node --test tests/mobile-builders.test.mjs tests/mobile-construction-ledger.test.mjs`.
These data cover focus, progress and sampled transforms. They do
not establish beam consumption, unobserved emission positions,
socket roll, or the behavior of other build options.
