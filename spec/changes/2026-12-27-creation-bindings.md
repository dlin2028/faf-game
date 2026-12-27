# Sim-34 creation bindings

Add seven level-zero names to the optional [sim-33 edition](../paint/d11/edition.md).
Keep its D11 additions and promotions, all defaults and earlier editions.
Sim-34 is an opt-in candidate. Keep sim-32 as the production default
and leave the installed provider untouched.
Use the [sim-32 models](../forms/sim-32/edition.json) as the parent.
Only the exact paths, names and slots come from [T104](../reference/fixtures/T104/findings.md).
The placements and hierarchy below are design choices for this project.

## Admit the calls in observation order

Require the [T104 checks](../reference/fixtures/T104/creation.test.mjs).
Read the [seven rows](../reference/fixtures/T104/a29-model-queries.tsv)
after T79 and before T07 under the [inventory rules](../inventory/README.md).
Each records a reference hit for a string on argument 2 of
`cfunc_EntityIsValidBoneL` under `test`, paired with a sim-32 miss.
Require final3 slots 26, 32, 38 in order, then final1 slots 111, 112, 104, 94.
Match the unit and case-sensitive selector below. For lowercase unit ID
`id` the full path is `/units/id/id_lod0.scm`.

Reject changed evidence, duplicate pairs, prior catalog hits or misses
for the same pair, reserved slots, conflicting labels and noninteger
or out-of-range indices. Preserve numeric selectors and negative controls.
Expect 5,509 generated query groups, 1,508 positive model and name pairs
and 155 negative pairs. Removing just these seven groups and names must
restore the [sim-33 catalog](../paint/d11/edition.json).

## Replace joints in physical slot order

| Unit | Slot | Selector | Parent | Absolute point in envelope fractions |
| --- | ---: | --- | ---: | --- |
| URA0104 | 26 | `Front_Right_Leg03_B02` | 0 | (0.31, -0.16, 0.28) |
| URS0201 | 32 | `CannonBarrel_L` | 1 | (0, 0.338, -0.062) |
| URS0201 | 38 | `AA_Barrel_L02` | 5 | (0, 0.338, -0.062) |
| XEA0306 | 94 | `AA_Turret02_Muzzle01` | 20 | (0, 0.188, 0.152) |
| XEA0306 | 104 | `AA_Turret01_Muzzle01` | 21 | (0, 0.188, 0.152) |
| XEA0306 | 111 | `AA_Turret03_Muzzle01` | 22 | (0, 0.188, 0.152) |
| XEA0306 | 112 | `AA_Turret04_Muzzle01` | 23 | (0, 0.188, 0.152) |

* Mirror the [light at 29](2026-12-26-trails.md) across X = 0.
  Keep `Char02`, `Char03`, `Char01` at 4, 5, 6 and the
  [medium clamp drawing order](2026-12-26-effect-names.md) 3, 25, 22, 23.
  The engine still scans physical slots in ascending order.
* Share the rest transforms of URS0201 slots 31 and 37 respectively.
  Use `Turret_Cannon` and `Turret_AA` as parents. Preserve the separate
  [AA controls](2026-12-26-attachment-points.md) at 36, 37 and 39.
* Place the XEA0306 effects along each existing barrel at the
  [aircraft marker depth](2026-12-26-attachment-points.md).
  The four barrels descend from turrets 12, 13, 17, 18 respectively.
  Keep both plasma tips at 91 and 119. Preserve all 18 transport hooks on each of the two
  aircraft, including their names, positions and block owners.

Require each old label to equal `Lug` followed by the decimal slot number.
The joint must be a leaf under root 0, own no vertices and have no
reserved binding or animation track on that model. Reject any other
occupant, including a hook. Keep each former
[panel position](2026-12-26-panel-owners.md) in sequence with root
fallback. None supplies a part. Give the markers no children or weights.
Never clamp joint indices to the 80-entry skin limit.

In the model recipes replace just the seven joint arrays with `[selector,parent,rest,0,local,[1,0,0,0]]`.
For each axis compute `rest = Math.fround(point * scale)` with the
existing mesh scale, then `local = Math.fround(rest - parentRest)`
in model units. Use binary64 arithmetic between rounds. All parents
have identity rest orientation. XEA0306 local Z is 18.360000610351562.
Use compact JSON with Node 24 number spelling, preserving `-0`.
Keep the original text outside the replaced arrays. Follow the
[mesh format](../forms/README.md#mesh), including signed zero in the inverse bind.

## Predicted file differences

Keep level-one prefixes of 13 joints on URA0104, 20 on URS0201 and
10 on XEA0306. All exclude every new marker. Only these three level-zero files change.
The label end is the first byte after the final NUL, before padding.

| Unit | Joints | Label end before / after | Joint offset before / after | New bytes | Growth |
| --- | ---: | ---: | ---: | ---: | ---: |
| URA0104 | 59 | 769 / 785 | 772 / 788 | 266192 | 16 |
| URS0201 | 45 | 480 / 497 | 480 / 500 | 322832 | 20 |
| XEA0306 | 120 | 1306 / 1363 | 1308 / 1364 | 407228 | 56 |

Repack NUL-terminated ASCII labels from byte 64 and zero-pad to four
bytes. Recompute every absolute label offset at joint byte 92.
Only header offsets B, V and I move by the aligned growth. Require the
other 108-byte records to match except for label pointers. Require
identical parts, vertex and index streams including owners, lower levels,
266 clips and all other payloads. Reject a swapped barrel parent even
when both rest points agree. Reversing the seven edits must recover the
complete parent model ledger.

Use the [cumulative format](../forms/editions.md) with 51 ASCII-sorted
rows against sim-20. Replace two sim-32 rows and insert XEA0306.
Keep `forms/current.txt`. Follow the [sim-33 rebuild](../reproduction/sim-33.md)
twice with `forms/sim-34/changes.jsonl` replacing the sim-32 table in
each 37-file brief.
Allow explicit `--edition sim-34` in the same [positions](../reproduction/editions.md)
as sim-33. For installation, verify the full sim-33 ledger first,
then replace exactly these three rows using `reproduction/sim-34-changes.tsv`
in the separately pinned, sorted [ledger format](../reproduction/contract.md).
Assign `reproduction-sim-34`
to generated entries. Pin both manifests and the full ledger independently.
Reject mixed editions. Compare every byte in both builds with production.
Expect 6,295 generated files totaling 2,667,240,325 bytes and 6,486
independent files totaling 3,467,030,658 bytes before the manifest.

## Falsification

1. Pin readers, writers, manifests, mounts and recording identities before
   and after each pass. Repeat [T104](../reference/fixtures/T104/method.md)
   on sim-33 and sim-34 with unchanged recordings and separate profiles.
   Predict seven parent misses and seven candidate hits at the table slots.
   Require every control including both `Floatation` misses. Compare
   plain and observed passes within each edition. Repeat the four
   [T85 ordinary controls](../reference/fixtures/T85/ordinary-findings.md).
   Preserve final3's missing report at 50 separately from its computed check.
2. Replay the untouched sim-32 A29 recording under both editions using
   [T100](../reference/fixtures/T100/method.md). Require the parent to
   reproduce the [nine errors](../reference/fixtures/T100/requests.tsv).
   Predict slot 26 for `cfunc_CreateLightParticleL` and the other
   six slots for `cfunc_CreateAttachedEmitterL` on argument 2 under
   `extended`. Verify each occurrence by
   actor, active model, exact API, argument, rule, type and selector.
   Record counts and order. A wrong slot or surviving error rejects
   the binding. A missing call leaves that case open.
3. Test fresh actors through creation, transport, aiming and combat
   as applicable. Exercise each XEA barrel separately under motion.
   Verify its marker follows only that barrel. Check mixed cargo order
   and the live callers independently of playback. Repeat A29 and the
   remaining [53 Atlas games](../reference/fixtures/T86/README.md)
   at capacity and check each untouched new recording against its own game.

Stop attribution on changed inputs, missing controls or observer effects.
Retain every attempt. Record the first differing command, state, check,
report, terminal beat and army result separately. If history changes,
test the implicated model alone and restore it in the opposite background
as in [T101](../reference/fixtures/T101/findings.md). Resolution alone
establishes no original pose, match agreement or FAF service result.
