# Where T02 first diverges

The test holds each stock scenario fixed and changes the remaining provider. The candidate passes 12 of 54 starts through beat 75. Scheduled checks alone pass 41. The first differing entries point to three separate behaviors. An additional change on SCMP_006 has no record in either player's first packet.

| First differing state | Maps | What changes first |
| --- | ---: | --- |
| Beat 1 | 12 | A family 5 entity that both providers created at startup has a different update. |
| Beat 1 | 1 | SCMP_018 changes both family 5 and prop updates. |
| Beat 1, 31, 52, 55 or 57 | 26 | Both providers create the same props. Their first entity updates differ in the same packet. |
| Beat 62 | 2 | One provider creates a unit one beat earlier for army 1. The first army 0 difference occurs at 63. |
| Beat 0 | 1 | SCMP_006 first differs outside the two observed views. Its first view difference is a prop update at 38. |
| No difference | 12 | Both scheduled checks and all 76 states match. |

These are disjoint classes based on the first differing packet. More than one change can occur later in a case. All 13 cases with a different scheduled check at 50 already have changed family 5 records at beat 1. [Isolated substitutions](substitutions.md) identify the generated unit models that reproduce those failures. The same trials separate group and child prop effects and isolate the unit timing change.

## Evidence

Use the T02 recordings and the sim-5 candidate from the new controlled comparison. The private reference mount and the private sim-5 mount share the original scenario. See T02 for the input identities and expected states. The trial has two AI players, seed 9821 and no human orders. Each start stops at beat 75. A match here establishes only this prefix for this recording. Stock terrain remains an external test input.

The assessor used two fresh readers per provider and scenario. Both used `--focus -1`, `--state-digests`, `--digests`, `--blueprint-order` and `--disk-trace`. One added `--view-packets 0` and the other `--view-packets 1`, both with `--view-packets-entries`. The native cadence gives checks at 0 and 50. A view reports the changes that this army would receive. Choosing the army leaves the unfocused state comparison intact.

Each pass checked the recording before and after replay, the map operation, all 5,334 registration positions, the reported exit, mismatch count and packet coverage. Each reference reproduced the frozen 76 states and both checks. Each candidate replay reproduced the states and checks of its separate sim-5 run without view diagnostics. Of 216 reader processes, 26 candidate readers returned exit 1 with one native mismatch each. The other 190 returned 0. None reported a crash. There were 79 to 92 native states and 79 to 93 view packets per reader including shutdown. The comparison ends at the live beat 75.

The two providers differed on 1,418 of 4,104 unfocused state samples and 13 of 108 scheduled checks. Army 0 saw 1,349 unequal packets and army 1 saw 1,417. Every unequal state except SCMP_006 beat 0 had an unequal view in at least one of these two projections at the same beat. No view difference occurred on an equal state in this comparison. The additional army 3 test localized SCMP_006 beat 0 to two unit updates. The original T10 measurements remain separate. The new T02 comparison has the same mismatch counts and first beats. Its recorded first differing state value on SCMP_006 changed.

[Army 0](view0.tsv) and [army 1](view1.tsv) use the same fields. Each row joins to the T02 start by scenario. A dash means no observed difference or no applicable record. All first fields with beat values are zero based. The count of changed states or views measures beats, including any difference at beat 0.

| Field | Meaning |
| --- | --- |
| `first_state`, `first_check`, `different_states` | Unfocused published state and native checks for both runs. |
| `first_role` | First class across both observed views and unfocused state. The label `outside_views` denotes an unexplained state difference. |
| `first_view`, `different_views` | First difference and number of unequal packets in this one view. |
| `first_army` | First unequal aggregate of army fields in this view. This aggregate has no per-entity entry. |
| `first_records`, `first_operations` | All changed record types and operations in this view's first unequal packet. A plus joins distinct values. Added and omitted refer to the candidate relative to the reference. Changed means equal record key and different digest. |
| `first_family5_updates`, `first_prop_updates` | Numbers of changed updates of the indicated kind at that first view difference. |
| Remaining fields | First unequal beat per indicated lane and family anywhere through 75, even after an earlier difference. |

The reader orders entries by entity identifier within each lane. Compare the ordered records, then pair by beat, lane and identifier to avoid treating an insertion as a sequence of changes. Each record code uses the lane followed by the identifier's high nibble. Lanes `c` and `u` create an entity or a unit. Lanes `e` and `n` update entity and unit fields. Lanes `d` and `x` delete and erase. Family 0 is a unit, 1 a projectile and 2 a prop. The source field identifies the army where applicable. Family 5 includes both script-created entities and collision beams.

The public reader's `src/headless/ReplayViewPacketCheck.cpp` defines the compared records in `WriteDigest`. An equal entity create record covers ID, blueprint identifier and creation tick. The entity update combines several fields, including health, attachment state and transform information. One changed digest cannot attribute a difference to a particular field. The army projections omit information in the unfocused digest. That digest includes the published Lua sync value and additional resource fields, as defined in `src/headless/StateDigest.cpp`. The projections also include fields absent from that digest. Compare each independently.

## Functional consequences

### Nonplayer attachments

The first differing family 5 records are entity updates for objects created in the initial packet. They belong to sources other than either test player. Check the initial creation, the first update after attachment and the next scheduled check. A matching selector and successful creation do not test the child's behavior on the next beat.

In the engine, `src/moho/entity/EntityLuaFunctions.cpp` assigns family 5 in `cfunc__c_CreateEntityL`. `CollisionBeamEntity.cpp` also reserves family 5. The T09 beam result applies to that identified weapon. A shared family number cannot identify a weapon on these starts. For attached entities, `cfunc_EntityAttachBoneToL` resolves both selectors. `Entity::CalculateAttachedTransform` in `Entity.cpp` applies the parent and child controls and normalizes the resulting orientation. The provider must satisfy those runtime relationships across orientations and update beats.

### Prop creation and removal

The changed prop updates at the first difference have matching creation records that same beat. Across all beats, 35 maps show a changed prop update and 19 show different prop deletions. T08 gives the exercised child identity for each group selector. Preserve child order, the creation beat, the separate entity updates and the subsequent deletion set. The engine's `cfunc_EntityCreatePropAtBoneL` in `src/moho/sim/SimLuaFunctions.cpp` creates a prop at the selected world attachment and aligns the child using its own root. Even correct identifiers and counts can produce different updates. On a new test field, compare the effects of controlled damage and reclaim operations as well as packet equality. No map layout or model pose is specified here.

### Construction timing

[Timing changes](timing.tsv) compare the first army 1 unit and projectile creation events from beat 50 onward for affected pairs. Each row pairs the same unit ID and the same projectile ID across providers. In SCMP_012 the next unit appears at 63 in the reference and 62 in the candidate. In SCMP_023 the beats are 62 and 63 respectively. The candidate advances five cases by one beat and delays six by one beat. Each next projectile follows one beat later. The two directions exclude a constant one-beat correction. Check the active builder's update, the new unit, the subsequent projectile and the army aggregate independently. These records do not identify the projectile's purpose or establish causation between the two events.

### Limits

A matching published update is weaker than a matching simulation. Keep all failure histories and both comparison lanes. Recheck complete natural matches after a change. A provider must work on held-out situations, including starts with no observed mismatch. The private diagnostic mounts and the original recordings stay outside the handoff. These comparisons supply no reproduction data for an original map or model.
