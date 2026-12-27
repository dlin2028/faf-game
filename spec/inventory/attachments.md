# Unit attachment requirements

Use the [FAF 3840 declarations](attachments.jsonl) for what the rules request,
the [reference slots](attachment-reference.tsv) for what the selected model
contains, the [lookup catalog](README.md) for calls observed during play,
and the [selected design](../forms/editions.md) for how the replacement moves.

## Check the reference before assigning a bone

Join the confirmed virtual model path and **case-sensitive** selector to
`attachment-reference.tsv`. A number is the zero-based reference slot,
including 0. A dash means the name is absent in that file. Preserve that
absence. A missing row means there is no determination here. The CLI's
`--gaps` still selects differences between declarations and the generated
design. Append the verified provider and reference slot to each row. Use
`?` for both when the exact pair has no measurement. Keep all uses in
order, including those with an absent or unknown slot.

| Reference source | Present | Absent | How to use the result |
| --- | ---: | ---: | --- |
| Original `units.scd`, names flagged on sim-36 | 161 | 20 | Reserve the measured indices. Keep the 20 absences. |
| Original `units.scd`, other declared names | 863 | 1 | Check existing bindings against these indices. |
| FAF `units.nx2` | 765 | 7 | Reuse the model provided by FAF. |

The specification review on 27 December 2026 verified both archives against
the [T01 pins](../reference/fixtures/T01/pins.tsv). For the 420
[T06 associations](../reference/fixtures/T06/actors.tsv) marked `query`,
group declared string selectors by path. Use the [observed provider](../reference/fixtures/T06/access.tsv)
and check FAF precedence. Compare each requested token to the
[SCM name table](../reference/models.md#scm-layout) in slot order.
Only the requested results are recorded. The 1,817 pairs span 310 models.
All 611 ordered T15 targets and 2,044 overlapping T06 string lookup
groups agreed. Static membership does not establish an active actor,
pose, animation timing or match outcome.

## Read a unit

From the repository root run `node spec/inventory/unit.mjs --edition sim-36 --detail xes0307`.
The [declarations](attachments.jsonl) are reusable across model editions with
the same pinned rules. The lookup adds edition-specific evidence.

| Field | How to use it |
| --- | --- |
| `requirements.weapons` | Preserve array order. `Label` can be empty. `TurretBoneYaw`, `TurretBonePitch`, `TurretBoneMuzzle` and dual variants control aim. Read each `RackBone` and ordered `MuzzleBones` separately. |
| `requirements.targetBones`, `build`, `display` | Use the ordered AI target list, General.BuildBones fields and display attachment fields for this unit. An absent field supplies no selector. |
| `namedSlots`, `numericSlots`, `observedMisses`, `calls` | Respect the exact [caller, argument type and result](../reference/model-queries.md). Preserve failed tests, sentinels and numeric zero. A successful lookup on one caller does not establish a particular firing event. |
| `authoredJoints` | For a generated mesh, index the [joint rows](../forms/README.md#files) from zero. Each gives label, parent, rest XYZ, rest frame, local XYZ and local WXYZ rotation. Follow parents to −1. Use model units and apply instance scale once. These are the independent design's values. Retained models stay opaque. |
| `requirements.animations`, `declaredClips` | Resolve display animation fields by path. Use the recorded frame count and seconds where available. Get exact independent tracks and keys from the [edition tables](../forms/editions.md). A file in the same directory alone proves no binding. |

**Example from XES0307.** The front beam uses yaw 1, pitch 4, aim 14
and firing points 14 and 15. The rear beam uses 3, 6, 17 and fires from
17 and 18. The Phalanx gun aims at slot 5 but requests
`Front_Turret01_Muzzle01` to fire. The left torpedo rack requests
`Projectile01`, `Projectile04`, `Projectile02`, `Projectile03` in that
order. The original model places the Phalanx muzzle at **16** and those
four torpedo selectors at **10, 8, 9, 7** respectively. All five names
are absent from sim-36. The [front beam supports](../changes/2026-12-27-beam-pairs.md)
use 8 and 9. The [rear supports](../changes/2026-12-27-crossbar.md)
use 10 and 16. Resolve all four conflicts before binding these names.
Renaming a support alone cannot validate aim.

Run `node spec/inventory/unit.mjs --edition sim-36 --gaps` for the grouped
list. On sim-36, 273 declarations on 91 units refer to 181 distinct
model/name pairs absent from a confirmed generated design. This includes
154 muzzle uses. Investigate the actual consumer before adding a name.
The report excludes prior observed lookup misses, unverified FAF models,
filename candidates and unknown associations. **Absence alone is not a
simulation failure.** A known slot still leaves the original transform,
motion and runtime overrides open unless independently measured.

## Capture the declarations once

Read the [T02 unit IDs](../reference/fixtures/T02/registry.tsv) in ordinal
order at startup on the standalone sim-36 build. Use the local T06
`final1` synthetic field and its seed. Replace the unit creation exercise
with read-only calls to `GetArmyBrain(1):GetUnitBlueprint(id)`.
Issue no orders. Use only the [pinned engine and packages](../reference/runtime-inputs.tsv)
and the generated installation. No original installation or model inspection.

Keep only functional selectors and their owners. Preserve weapon and rack
order, repeated muzzles, selector case, numeric zero and omitted fields.
Record the weapon label, turret yaw, pitch and muzzle selectors, rack
and muzzle arrays, target bones and build attachment fields when present.
Reject missing or duplicate units, malformed records, a changed package
identity or disagreement with the ordered [T15 targets](../reference/fixtures/T15/targets.tsv).
Check the four XEA0306 first muzzles against the
[independent weapon observations](../reference/fixtures/T113/method.md#move-one-barrel-at-a-time).

Use an existing slot only for the exact model and selector. An unresolved
request stays open. Do not invent a slot, pair adjacent calls or copy a
different weapon's mount. A declaration does not prove the weapon fires,
the script uses that field, or the model has the intended pose.

## Reproduce the table when the rules change

Use the [T06 input generator](../reference/fixtures/T06/build-inputs.mjs)
and the server setup in [construction.mjs](../../tools/construction.mjs).
In a private copy of `final1`, keep the script before `local candidates=`.
Append a local `RegisteredUnits` array of quoted T02 unit IDs and the
[observer](attachment-fields.lua). Keep the approved standalone mounts,
empty preferences and seed 9821. Stop at beat 2. Run
`node spec/inventory/attachment-records.mjs PRIVATE_SERVER_LOG` and compare
the resulting JSON lines with the table. Never commit the log.

The 27 December capture used the [sim-36 historical manifest](../reproduction/sim-36.md)
and [pinned server](../reference/fixtures/L02/builds.tsv). The server
exited zero and reported all 675 IDs. Session startup logged unavailable
preferences and a `GetPreference` error. All 611 target entries in 429
T15 cases matched, including repeats and empty lists. The four T113
first muzzles resolved to 104, 94, 111 and 112 in the documented order.
This capture covers startup declarations only.
