# T515 · Second death action in sim-109

Apply [T514](2026-12-31-second-death-targets.md) to the sim-108
baseline. The [paired control](../reference/fixtures/T514/README.md)
isolated wrong coordinates returned to eight UEL0401 projectiles
after XEL0305 died. The first unequal component was X at script
tick 137. The ordinary recording matched throughout.

## Provider

Use the existing land action generator and the three signed T468
tracks for group 308. Bind the root as XEL0305. Preserve the original
numeric hierarchy 0 → 1 → 4, scale, clip timing, and placement of every
other track. Use the existing parent composition, interpolation and
hold rules for all callers. Do not identify a projectile, seed, tick,
map or opponent in production logic.

Change only `/units/xel0305/xel0305_adeath02.sca`. The expected
6,616-byte action has SHA-256
`4fe6c3a7b1bfb17b3df984b1a0e8c66314d5d5f8cbdb9bc0156e5b673679d50c`.
Check all 1,777 generated model and action records against sim-108
and encode them independently. Keep earlier recipes, the default
build and the selected Player installation unchanged.

## Acceptance

Rebuild from the independent specification and compare generated
files and installed manifests. Rerun the two T514 recordings on an
ordinary installation without overlays. Require the same 102 births,
all 164 flight and target readings and 114 observed control states.
Compare group 307 and 309 controls separately. An omission of the
new bindings must reproduce the observed sensitivity. Keep the
65 getter and 75 control errors separate from changes to live states,
damage and outcomes.

Repeat the ordinary combat, movement, transport and differential
comparisons with the same reference identities. Count distinct
recordings, states, checks, missing stored reports, events, observations
and shutdown failures separately. Continue the long AI comparisons.
Preserve map requirements and distinguish all capped evidence from
a completed match.
