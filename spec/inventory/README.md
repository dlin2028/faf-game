# Non-map provider inventory

This contract defines the independently authored files for the Windows x64 engine and FAF 3840 in [revision 2](../SPEC.md). It consolidates [assembly](../reference/assembly.md), [provider selection](../reference/dependencies.md), and the supplements listed below. Use only the screened tables in the handoff. Apply the [evidence boundary](../reference/rights.md) to the catalog itself. Keep it in development.

## Scope and identity

Generate exactly one file for each `files` entry. Keep the pinned engine, its hooks, and the nine FAF packages separate. Mount the authored root after those packages. Never generate an entry in `retained`. That list identifies NX2 paths observed in the included traces. It covers a subset of the retained packages. Unobserved lookups remain unknown. Do not fill in adjacent variants, infer a failed lookup, or create an alias for a missing file.

The scope excludes map folders, scenario companions, missions, launch modules, packaging files, and media outside the listed families. It includes UI and environment assets that belong to the residual providers. A display link, mesh identifier, filename warning, or negative result cannot add a file. Join a resource by full virtual path and the winning provider. Paths use a single leading slash, lowercase ASCII and forward slashes. Preserve internal spaces. Reject aliases, traversal, device names, alternate streams, and duplicate definitions. Preserve the case of values inside files.

## Source order and totals

Table paths below are relative to [reference](../reference/). A trial name stands for `fixtures/<trial>/`. The current edition has **5,238** authored paths. Every path needs usable content, including paths known only from existence checks. The two roles describe evidence. A `load` means a positive map, read, or open event. A `stat` means a positive lookup alone. A later data operation promotes the role permanently. An operation cannot prove successful decoding, display, or playback.

| Family | Base measurements | Additions | Load | Stat | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| DDS | 3,046 | 489 | 1,680 | 1,855 | 3,535 |
| SCM | 523 read and 899 presence | 14 | 549 | 887 | 1,436 |
| SCA | 109 read and 144 presence | 13 | 123 | 143 | 266 |
| Prop | 1 | 0 | 1 | 0 | 1 |

The base access evidence is T01, T02, T03, D01, T06, T06 `actions-access.tsv`, and T04. Use each trial's `access.tsv` unless noted. D03 contributes DDS evidence. For aggregate traces require agreement between positive data operations and `data_on`. Keep NX2 entries out of the residual union even when they carry selector observations. Check T07 against existing paths. Each later table adds only its own measured fields. Reject contradictory results, unresolved providers, and incomplete source coverage.

### Textures

Start with [texture-dimensions.tsv](../reference/texture-dimensions.tsv). At each step add `textures-extra.tsv` and apply `textures-promotions.tsv` to earlier stat rows. Preserve every promoted header. Match the roles and complete promotion seat lists to `seatN.tsv`. D10 reports deltas by seat in `measurements.tsv`. Check the delta counts against `captures.tsv`. Keep the replay and paired measurements distinct.

| Trial | Additions | Promotions | Cumulative paths |
| --- | ---: | ---: | ---: |
| D04 | 304 | 434 | 3,350 |
| D05 | 14 | 3 | 3,364 |
| D06 | 80 | 8 | 3,444 |
| D07 | 56 | 36 | 3,500 |
| D08 | 19 | 0 | 3,519 |
| D09 | 10 | 0 | 3,529 |
| D10 | 6 | 1 | 3,535 |

Record positive source dimensions, the mip count including level zero, and the encoding. An empty or zero count denotes one level. Preserve bitmap dimensions with borders. All 205 cursor paths require 32 by 32 pixels, one level, and uncompressed B8G8R8A8 with alpha. Respect the caller's hotspot. Follow [the DDS consumer rules](../reference/textures.md) for alpha, masks, block layout, and mip reduction. The source metadata alone cannot identify a cube, volume, or 2D resource. World detail and independently authored imagery remain design choices within the consumer constraints.

### Models and animation

Merge [model-limits.tsv](../reference/model-limits.tsv) and [model-presence.tsv](../reference/model-presence.tsv) with three D07 `models-extra.tsv` rows, the distinct [move correction](../changes/2026-12-26-move.md) in D07 `move-extra.tsv`, and three T23 `models-extra.tsv` rows. Check every seat of D04 and D07 for the move read. D04, D06, and D07 first read four, one, and seven earlier presence paths respectively. Preserve the original header and count each file once.

Merge [animation-timing.tsv](../reference/animation-timing.tsv), [animation-presence.tsv](../reference/animation-presence.tsv), and T23 `animation-timing.tsv`. T07 promotes the existing URL0106 death clip. Match all T23 additions to the positive cases and providers in [T23 access](../reference/fixtures/T23/access.tsv). Keep the isolated shield control distinct from the ordinary recordings. Use the actual resolved model path.

Add five SCM rows from [T40](../reference/fixtures/T40/models-extra.tsv). Join each `read_in` case to one request and both controlled readings. Require a successful reference call with one additional data path and the corresponding negative control. Preserve a shared path once with all its positive cases. The p02 and p03 requests resolve to different stems. Deriving these filenames from the request would be wrong. The controls record mismatches and state differences. This evidence identifies dependencies only.

Add two new paths and four mesh requests from [T47](../changes/2026-12-26-beacon-projectiles.md). Cases p01 and p02 use files already present. Cases p03 and p04 add the [two level-zero models](../reference/fixtures/T47/models-extra.tsv). Check every request, including the reused files. Retain prior sources and record both earlier and later uses of the same path.

Use version 5 for this profile. SCM `bone_count` is the exact total, including non-skin slots. Ordinary indices start at zero and end at count minus one. SCA `frame_count` includes both endpoints. Preserve the exact positive binary32 `duration_seconds`. A rate or a rounded tick count cannot replace it. Follow the [binary layouts](../reference/models.md) and [timing contract](../reference/timings.md). Presence measurements constrain the header even if the trial never read it. No table here assigns an animation to an actor or supplies a track list, pose, hierarchy, or geometry.

### Wreckage and split props

Register only `/props/defaultwreckage/defaultwreckage_prop.bp`. Require its prop entry at zero-based ordinal 4940 of the 5,334 records in [T02](../reference/fixtures/T02/registry.tsv). Supply only `RECLAIMABLE` in the authored category list per [the registration correction](../changes/2026-12-24-wreckage.md). Require `RECLAIMABLE` followed by `OBSTRUCTSBUILDING` once each after initialization. Apply [all other prop postconditions](../reference/rules.md). Leave the existing module and registry order intact.

[T08](../reference/fixtures/T08/children.tsv) identifies 655 child results on 40 grouped models. For each model cover every non-root slot once. Require the source and all 61 distinct child IDs in the retained registry. Under [the split rule](../changes/2026-12-24-children.md), derive a usable label from the child basename without `_prop.bp`, an underscore, and the decimal index. This convention supplies a functional label. Only the child ID is measured. Preserve this distinction when checking names and collisions. Never generate another blueprint for a child.

## Selector obligations

Use `model-queries.tsv` from T01, T02, T03, T04, T06, T14, T15, T16, T23, T26, T32, and T35. Then apply T35 `a06-model-queries.tsv`, `a09-model-queries.tsv`, `a10-model-queries.tsv`, `a11-model-queries.tsv` and `a14-model-queries.tsv` in order. Follow with T41, including its a06, a09 and a10 queries in the same order. Then read T42 a11, b11 and c11 in that order. Continue with T45 a09 and b09, T46 a30 and a29, T48 a11, T50 c09, T53 d09, T56 e09, T57 a30 and a14, T63 a30, T59 a29, a52, a07 and a28, then T79 a29. T57 a14 and T59 a52 and a07 add no new names. Each suffix selects the corresponding lowercase prefix before `-model-queries.tsv`. T07 supplies 351 corroborating groups. Check its bounds and names without adding a second contract. Keep T16 `control-queries.tsv` as a subset check. The contract contains 5,502 groups on 428 generated models and 2,241 groups on 118 retained models. A group can represent repeated calls across several tests.

The generated models have 1,501 distinct positive model and name pairs and 155 distinct negative pairs. The positives include 1,497 direct pairs and eight carrier callback pairs. Four pairs appear in both sets. Apply [the resolver rules](../reference/model-queries.md) separately for entity and actor. Merge only mutually consistent observations on the same full path.

* A string hit requires its exact case-sensitive token at the reported zero-based slot. A carrier callback constrains its reported name and slot. One name cannot resolve to multiple slots. One slot cannot have two names. A measured miss must remain absent. Keep `AttachPoint` passenger tests separate from carrier substring matching.
* Numeric `same` results preserve every member of the inclusive, comma-separated runs. Validate each endpoint. A count must equal the header. Honor `-2` and `-1` only at bindings that admit them. An observed extended nil maps to `-1`. Neither sentinel allocates a slot. Reverse observations with omitted arguments reveal no name or index.
* Check T06 against both access tables. Keep T14 and T15 target order, repetitions, and misses under the retained rules. The T14 slider is a separate test. Cross-check later validity probes against the identified actor, path, exact selector, and tested outcome. A failed candidate operation alone cannot supply a reference result.
* T35 A02 binds `Turret_Recoil_Left` at slot 3 on UEL0205. A06 reuses that result and binds `Contrail_Left` at slot 14 on XAA0202. A09 reuses A06 and binds `Turret_Muzzle_Left01` at slot 6 on UEB2304. A10 binds `Turret_Muzzle01` at slot 4 on XSB2104. A11 and A14 supply [ten measurements for nine additional names](../changes/2026-12-26-shoals.md). Each trial records DRL0204 at slot 21. T41 adds [five subsequent effects](../changes/2026-12-26-follow-on-effects.md) confirmed after fixing the first calls. T42 adds [three trail and emitter labels and two wingtip names](../changes/2026-12-26-atlas-continuation.md) after the shoals tests. Each paired control requires an observed hit in its reference provider and a miss on its earlier generated actor. Record the number of reports in the actual control even when it is less than the number of checks. These are measured reference obligations. Verify candidate behavior separately. Never derive a symmetric selector, another LOD's names, or extra attachment capacity from these results.
* [T45](../changes/2026-12-26-second-sleeve.md) adds a sliding collar and a separate tip. [T46 A30 and T48 A11](../changes/2026-12-26-terns.md) supply 16 new names. [T46 A29](../changes/2026-12-26-outer-rigs.md) supplies 26. The catalog groups T46 together even though A29 was measured later. [T50 C09](../changes/2026-12-26-lacuna.md) and [T53 D09](../changes/2026-12-26-lacuna-d09.md) add two successive UEB2304 attachments. Check the six mounts and each previous recording before accepting the later controls. The [two stationary panels](../reference/fixtures/T53/verification.md) follow the first available panel slot.

* [T57](../changes/2026-12-26-trails.md) binds nine additional names at measured indices. Its [verification](../reference/fixtures/T57/verification.md) separates a lookup success from the mismatches in all four independent simulation tests. The [next review](../changes/2026-12-26-selector-inventory.md) adds 20 names from [T63](../reference/fixtures/T63/findings.md) and [T59](../reference/fixtures/T59/findings.md), including three that other cases cite as prior measurements.
* [T79](../changes/2026-12-26-sim-32-inventory.md) adds five measured names from the sim-30 Outer Beacon recording. Its [short controls](../reference/fixtures/T79/short.md) preserve the independent check differences on all four creation fields.

Leave all other slots available for independent authoring under the binary and consumer rules. A name can affect wildcard matching, transport scans, or prop splitting. Test those behaviors separately. Do not treat an unobserved name as a measured miss. Numerical consistency establishes neither motion nor compatibility.

## Machine contract

`compile(reference)` in `catalog.mjs` takes the reference directory. The result contains `version`, `files`, `retained`, and `summary`. Sort the two file arrays by virtual path in code unit order. Each authored entry carries `vpath`, `provider`, `family`, `source`, and `role`. The provider identifies the observed source. A source is a handoff table, never a local filesystem path. Family fields preserve the names above. Store exact durations as decimal strings.

`observed` lists the access trials and `loads` distinguishes contributing seats and cases. `promotion` identifies the promotion table or first later trial for an earlier presence row. `requests` links the controlled T23 shield and T40 and T47 projectile requests to the resolved path. A retained model can have only a positive lookup in the access tables and a separate later selector result. T16's shield collider is such a case. Preserve both observations.

SCM `names` contains `{name, index}` records in index order. `misses` lists measured absent names. `numeric` lists ordinary indices actually requested by number, including T07 observations. `children` contains `{index, spawned_blueprint, label}` records. `targets` preserves T15's ordered target requests per actor, including empty lists. `queries` keeps grouped caller, argument, policy, selector, result, source, and test details. T07 groups are identifiable by their source and counted separately. Keep unknown requirements out of these arrays. Never consume the catalog as a substitute for the original evidence in a runtime comparison.

Use Node 24 from the directory that contains `spec`.

```text
node spec/inventory/catalog.mjs
node spec/inventory/catalog.mjs --json
node --test spec/inventory/catalog.test.mjs spec/inventory/selector-inventory.test.mjs
node --test spec/reference/fixtures/T79/*.test.mjs
```

The first command checks the edition and prints counts and the SHA-256 of the canonical catalog. The second writes that catalog as compact UTF-8 JSON with a single final LF. `--check` compares standard input byte for byte against a fresh compilation. The digest checks this catalog's identity. It does not constrain independently authored bytes. Use the tests to check conflicting evidence and unsupported inferences.

The [edition](edition.mjs) lists accepted supplements and test pins. Review new evidence before extending the list. Add a T35 case, its shared prefix, and its grouped query count to `atlas`. Update the respective T40 or T47 row count in `measurements` only for distinct newly measured model paths. The `--propose` mode runs the source checks and reports proposed totals and a digest without accepting them. Check the actual changes, update the edition pins and this reference, and run the regular checks again.

An offline check cannot inspect a candidate's mounted winners, decode its files, prove native results, or authorize distribution. Require the separate [provider tests](../reference/provider.md) before making any such operational claim.
