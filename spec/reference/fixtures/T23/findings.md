# T23 observations on sim-5

The ten local trials exposed missing models and callbacks even when the server and reader agreed. The [trial ledger](trials.tsv) records eight accepted trials and two rejected recordings. Each trial used its own generated world and recording. All live states and all scheduled digests agreed with independent playback in every case.

Case 004 ended at beat 6595. Its recording included an extra VerifyChecksum at beat 6600 after 6601 prior Advances. Case 006 ended at beat 11563. Its last recorded report covered 11500. Both processes produced the same digest at 11550, but the recording lacked that report. Preserve the failures as coverage issues. The logs give no evidence that a mesh warning caused either rejection.

## Models and clips

The [warning ledger](warnings.tsv) counts each process separately. Each server set and reader set recorded 330 warnings for `cifneutronclusterbomb01` and 2,310 for `cifneutronclusterbomb02`. The four affected cases had 864 warnings in 006, 336 in 008, 1,344 in 009, and 96 in 010. Case 009 alone had 168 for the first projectile and 1,176 for the second.

The sim-5 reader mapped the projectile blueprints and scripts. The reference reader on 009 read both LOD0 models from `projectiles.scd` twice each. Neither model had an earlier timing or presence row. Both headers report version 5 and one slot. Use independent models with the measured names and counts in [models-extra](models-extra.tsv). Keep the existing rule package. The reference arm first differed at state 1 and check 50. No conclusion about the cause of divergence follows from these access events.

No sim-5 log line explicitly reported a missing animation. The 009 and 010 reference traces identify 13 clips absent from the earlier timing and presence tables. Five occurred in both runs, one only in 009, and seven only in 010. The [supplemental timing table](animation-timing.tsv) records the version, frame count, and duration for each successful new read. These observations cannot establish a movement curve or explain a specific change in gameplay. Neither run added a DDS data read outside the earlier texture table.

The 010 sim-5 reader recorded two failed shield model loads and two `SetMesh` faults. Its reference arm first differed at state 1 and check 50. That arm ended after 11,262 states, compared with 19,922 on sim-5. No shield model load appeared in the late reference trace.

The [isolated shield control](shield.tsv) passed the exact `ShieldSection01_mesh` request to a temporary entity. The reference call succeeded with one new data read from `effects.scd`. The model was `/effects/entities/spheresection01/spheresection01_lod0.scm`, version 5 with one slot. The sim-5 control reproduced the load warning and failed call. The first state and check differences occurred at 5 and 50 in both comparisons against ordinary playback and between providers. This control establishes the dependency only.

## Named lookups

The 006 and 010 selector observers matched their plain readers over the full playback, including the shutdown tail. The [request table](requests.tsv) preserves each newly observed call. The passenger routine made 37 ordinary misses on previously untested pairs. Another 1,986 ordinary misses across these two cases agreed with measured negatives. Keep those absent.

All nine newly tested pairs failed on sim-5 and succeeded on the reference models in the [targeted validity tests](model-queries.tsv). The two independent T06 controls agreed with their own uninstrumented readers over 61 states and two checks each. The first cross-provider differences were state 5 and check 50 in both. The controls establish named slots. They do not establish matching motion, effects, or targeting.

| Unit | Call in the late reader | Selector | Reference slot | Calls |
| --- | --- | --- | ---: | ---: |
| uel0303 | CreateSlider | Barrel_R | 21 | 3 |
| uel0103 | GetBestAttachPoint | AttachPoint | 4 | 31 |
| uel0307 | GetBestAttachPoint | AttachPoint | 9 | 6 |
| uea0204 | CreateTrail | Contrail_Left | 2 | 48 |
| uaa0204 | CreateTrail | Contrail_L | 2 | 11 |
| uea0204 | CreateAttachedEmitter | Projectile | 5 | 1 |
| uaa0204 | CreateAttachedEmitter | Torpedo | 1 | 1 |
| uas0201 | CreateAttachedEmitter | Projectile01 | 6 | 1 |
| ueb2305 | CreateAttachedEmitter | Muzzle | 5 | 1 |

The 006 slider did not report a unit ID. Its loaded model maps to one T06 unit. Cases 008 and 009 each report one more `uea0204` motion callback failure for `Contrail_Left`. The observer counts above cover only 006 and 010. Retest the actual consumers after binding these names. A failed first lookup may prevent subsequent requests in the same callback.

## Other script failures

The standard counter classifies messages starting with `Failed to run` under `otherWarning`. This includes callback failures. Check the native logs as well as the trial summaries.

| Logged operation | Server calls | Reader calls | Scope |
| --- | ---: | ---: | --- |
| Discarded game object in UEF effect handling | 133 | 133 | 005, 006, 007, 008, 010 |
| GetLocationCoords on a missing method | 16 | 16 | 002, 003, 005 through 010 |
| GetPreference during initialization | 10 | 10 | Every trial |
| OnAdjacentTo with a nil table index | 4 | 4 | 008 |
| OnNotAdjacentTo with a nil table index | 1 | 0 | 008 |
| ParseEntityCategory received nil in EngineerTryRepair | 1 | 1 | 006 |
| PlatoonDisband on a missing method | 1 | 1 | 009 |

The 009 reference reader also logged one missing GetLocationCoords method and the initialization fault. It separately logged an invalid Patrol argument. The 010 reference reader logged four missing GetLocationCoords calls, four discarded objects, and one initialization fault. Early provider drift prevents attributing unmatched calls to either provider. The discarded object, location, initialization, adjacency, repair, and disband faults have no demonstrated missing model or clip dependency. Keep them separate from provider changes. Check the gameplay effects of adjacency and AI failures independently.
