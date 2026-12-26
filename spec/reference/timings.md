# Model index limits and animation timing

The [model limits](model-limits.tsv) give the exclusive upper bound for ordinary bone indices on 523 models with recorded reads. The [animation timings](animation-timing.tsv) give the duration and frame count for 109 clips with recorded reads. Separate tables cover paths with only existence checks. See the [file layouts and playback rules](models.md) and [observed selector behavior](model-queries.md).

The reference uses Windows x64, FAF 3840 and `scfa-re` revision `3478e1617c8d20e97d5ec1789c58b70ebf759406`. Engine paths below start at `src/moho/`.

## Coverage

Each UTF-8 table has one tab-separated row per distinct virtual path in its evidence class. The read counts overlap across runs.

| Read evidence | Model paths | Clip paths |
| --- | ---: | ---: |
| [T01 partial replay](fixtures/T01/access.tsv) | 38 | 0 |
| [T02 map starts](fixtures/T02/access.tsv) | 285 | 21 |
| [T03 natural finish](fixtures/T03/access.tsv) | 74 | 28 |
| [D01 desktop](fixtures/D01/access.tsv) | 25 | 0 |
| [T06 creation](fixtures/T06/access.tsv) | 308 | 86 |
| [T06-actions](fixtures/T06/actions-access.tsv) | 22 | 8 |
| [T04 choice and roster replay](fixtures/T04/access.tsv) | 65 | 10 |

`vpath` is the lowercase path with one leading slash. `provider` names the supplying archive in the [reference inventory](fixtures/T01/pins.tsv). The tables cover only installation SCD providers. They exclude FAF NX2 entries even when a T06 trace reports a read.

`read_in` lists only the runs with a read, separated by commas. In T02, T04 and both T06 tables, `operations` includes `read` and `data_on` identifies the cases. In the other runs, `read` exceeds zero. No model or clip qualified by mapping or opening alone. The [trace](dependencies.md) can record a read before the transfer finishes. It establishes neither a successful load nor a particular selector call, play request or wait.

T06 creation adds 198 models and 67 clips to the earlier read set of 324 models and 42 clips. Each T06-actions read path also has a read in at least one of the other tables. The action observations add evidence about when a path is requested. T04 adds one model read for the faction 4 adjacency node formerly found only by name. Its previously measured header remains the same.

## Existence checks alone

The [model presence](model-presence.tsv) and [animation presence](animation-presence.tsv) tables cover 899 more models and 144 more clips. A path qualifies only with a positive simulation `stat` and no read, map or open in any included run. Desktop checks alone cannot qualify a path. The comma-separated `stat_in` column identifies the traces with a positive check. All seven traces report each of these paths.

An existence check can change model selection. In `resource/blueprints/RMeshBlueprint.cpp`, `RMeshBlueprintLOD::Init` keeps an implicit model path if the file exists. `RMeshBlueprint::GetMesh` later tries candidates in order. The first successful candidate supplies a skeleton. The presence table gives the index bound to test if that candidate loads.

For a clip, the lookup establishes only that the path existed. If a later action passes that path to `PlayAnim`, its duration can affect a waiting task. The header values give conditional test inputs for that action. The traces do not identify the caller of each existence check or show that the simulation consulted these header fields. An absent row supplies no evidence of a failed lookup.

## Model bounds

`bone_count` includes attachment slots. For a loaded model with this skeleton, ordinary integer indices satisfy `0 <= i < bone_count`. At the strict entity resolver, the last valid index is `bone_count - 1`. Passing `bone_count` raises an error. Negative sentinels depend on the binding. An entity without a model can report zero. A retained animation actor can still use a different skeleton.

`resource/SScmFile.h` defines the total at byte 44. The constructor in `animation/CAniSkel.cpp` sizes the bone array from that field. In `entity/Entity.cpp`, `GetBoneCount` returns the array length and `ENTSCR_ResolveBoneIndex` applies the bound.

The assessor joined the native count results to the same path and run. All 7 [T01](fixtures/T01/model-queries.tsv), 80 [T02](fixtures/T02/model-queries.tsv) 29 [T03](fixtures/T03/model-queries.tsv), 8 [T04](fixtures/T04/model-queries.tsv) and 4 [T06](fixtures/T06/model-queries.tsv) count rows agreed with the header. They cover 103 distinct models. The other 420 read models and all 899 presence models have only header evidence for the count.

All 3,559 grouped rows with status `hit` in those five query tables resolve within the corresponding bounds. The check used the returned numeric index or every endpoint of the input ranges when the result was `same`. The check excludes special indices, callbacks, failed lookups and omitted results.

## Clip duration

`duration_seconds` gives the exact decimal value of the binary32 duration D. Preserve D when writing a replacement. `GetAnimationDuration` returns D for a loaded clip. The frame count F in `frame_count` controls sampling. The engine calculates the frame position as `((F - 1) / D) * time` in that order. Duration comes directly from the header. No assumed frame rate or frame timestamp enters this calculation.

Playback starts at time zero. With a positive rate, no motion goal and motion scaling enabled, each active update adds `rate * 0.1f`. A nonlooping clip clamps at D and signals the waiting task there. A loop wraps instead. Zero rate signals immediately. Seeking changes time without publishing completion. The next update reevaluates the event, as does setting the rate. See the [playback rules](models.md#playback) for reverse and motion-dependent cases.

One predicted test uses D from `/units/ual0001/ual0001_awalk.sca`. Start at zero with rate 1, no loop, no motion goal and default flags. Round each addition to binary32. After update 28 the time is `2.7999994754791259765625`, below D of `2.7999999523162841796875`. Update 29 clamps and signals. Rounding up `10 * D` in double precision predicts 28. This example tests the clock independently of the actions in T02.

See `AnimationClipHeader`, `GetAnimationDuration`, `AdvancedAnimationTime`, `ShouldSignalAt`, `FramePositionAt`, `ManipulatorUpdate` and `UpdateTriggeredState` in `animation/CAnimationManipulator.cpp`. The playback header identifies byte 8 as the frame count even though `resource/RScaResource.cpp` uses another field name.

## Measurement limits

The assessor matched only eligible paths in their recorded providers. Matching ignored ASCII case and normalized separators. Each match was unique. The ZIP directory and local header agreed on the path, flags and storage method. All matches used unencrypted, stored entries. The assessor checked entry bounds and read only the following fields by byte offset. All numbers use little endian order.

| Type | Signature at 0 | Unsigned 32-bit fields | Binary32 field |
| --- | --- | --- | --- |
| SCM | `MODL` | `version` at 4, `bone_count` at 44 | None |
| SCA | `ANIM` | `version` at 4, `frame_count` at 8 | `duration_seconds` at 12 |

Both formats reported version 5 throughout. Repeating the reads reproduced the header data byte for byte. The T04 classification update reused those verified fields. A separate check verified every trace join and exact decimal duration. The assessor read no frame data, track lists, bone records, bone names or geometry. These field checks leave the rest of each file unvalidated.

The tables provide no clip-to-model binding, actual playback rate, loop state, completion tick or physical behavior. Independent assets still need selector, motion and gameplay tests against the [recorded scenarios](experiments.md). The replacement runs without the reference installation.
