# T521 · Rider controls in sim-111

Start with sim-110. Apply the [T519 measurements](2026-12-31-alternate-riders.md)
to URL0106 and XAL0305. Both riders can survive the loss of URA0104
long enough to create a sinking helper. The world pose of slot 0 at
creation determines the helper transform. The timer subsequently
compares a selected slot with the surface. A submerged slot can
consume a lifetime draw before the next wait. The held fold also
affects these slots. Restoring the helper alone can introduce a
new disagreement at the waterline.

## Construction

Read the [46 local contributors](../reference/fixtures/T519/inputs.tsv)
and [signed samples](../reference/fixtures/T519/values.tsv) in
ascending action group and numeric slot order. Follow the
[existing channel rule](2026-12-31-seraphim-sinking-edition.md).
Use the unchanged parents, rest poses, scale, action names, clocks,
track order and durations. Reject any binding inconsistent with the
slot, roster, channel digest, selector or action. A numeric lookup
uses the existing generated joint name, including Lug plus its
decimal slot where assigned. Use the supplied XYZ WXYZ in local
space with binary32 operations. Preserve signed zero.

Group 289, slot 5 crosses quaternion hemispheres between zero-based
samples 34 and 35. Among the 46 expanded inputs this is the only
negative adjacent quaternion dot product below −0.000001. Preserve
both signs. Authenticate all 91 rows of Lug5, including translation,
against the [binding](../reference/fixtures/T519/bindings.tsv) on
this path alone before accepting the crossing. Reject a changed bit,
a missing track or a sign discontinuity on any other unapproved path.

Apply the [replacement and append lists](2026-12-31-alternate-riders.md)
after prior rider controls. Group 245 replaces slot 0 and appends
1, 2, 4, 5 and 7. Keep 246 and 247 unchanged. On the heavy rider
keep the 288 root and the first two 291 tracks. Replace only the
specified 289, 290 and 291 tracks. No model changes or engine
overrides. Preserve the normal choice of action, held fold followed
by death, local interpolation and parent composition. Keep previous
editions, default build and Player selection.

## Falsification

Require exactly the five [combined outputs](../reference/fixtures/T519/files.tsv)
labelled `both` and reproduce both the generated and independently
encoded bytes. Verify two isolated builds and the previous edition's
rejection. Check the 11 ordinary and 11 observed cases without an
overlay. Include repeated choices of 246 and 290, previously aligned
288, the first fold discrepancy at script tick 37, helper birth at
265, attachment, timer draws and rider removal or continued presence.
Check all supplied intermediate local and world poses at the
reference consumers. Keep differences seen only on hypothetical
candidate branches separate.

Recheck the paired suite, air transport, four T114 recordings,
T03, T04, T07, combat and AI games. Record live and ordered
differences, missing stored reports, post-cap differences and
unverified outcomes separately. A new live failure, an earlier
wrong operation or a changed unrelated control rejects the edition.
