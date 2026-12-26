# Implementation handoff after revision 2

This addendum records the playable private provider and the acceptance evidence as of 26 December 2026. Keep the [revision 2 baseline](SPEC.md) intact. Use the more specific instructions below for later observations. The original acceptance criteria still apply.

**The data for the independent game can be reconstructed without the original installation. The full vanilla-compatible game cannot yet be built from these observations.** The [reconstruction](reproduction/README.md) produced all 6,276 files of the sim-24 provider. With 191 separately supplied runtime inputs it ran two recorded scenarios, and the two implementations exchanged four recordings. This result is specific to the selected data and build. A replay difference identifies a missing behavior without necessarily explaining how to implement it.

## Build the independent provider

1. Check the [provenance limits](reference/rights.md), [map controls](changes/2026-12-24-map-rights.md), [private deployment inputs](reference/runtime-inputs.tsv), [VFS rules](reference/dependencies.md) and [ordinary engine ownership](reference/provider.md). Do not mount a reference installation in a playable build. Restrict historical controls that use such inputs to the assessor. Preserve the package order and ordinary client behavior.
2. Use the [resource inventory](inventory/README.md) and [edition](inventory/edition.mjs) for the current file set. They extend [the original assembly instructions](reference/assembly.md). A path's role reflects positive use or an existence probe. A retained dependency takes precedence where specified. The inventory compiler can be run entirely inside this handoff with Node 24. The [independent file reader](inventory/check-generated.md) applies it to candidate resources. Lookups on one model cannot be used as a license to infer the same names on another model. For the independently specified art, use the [model forms](forms/reproduction/README.md), [surface data](paint/reproduction/README.md), and [edition selector](reproduction/editions.md).
3. Construct the [independent fields](atlas/README.md) and [seven smaller worlds](atlas/desktop/relay.md) as described below. Use their real IDs. Add the [field atlas](changes/2026-12-26-field-picker.md), [skirmish planner](changes/2026-12-26-custom-skirmish.md), [local recording browser](changes/2026-12-26-recordings.md) and [LAN actions](changes/2026-12-26-local-lan.md). Keep desktop and native server sessions distinct. Do not substitute a mock simulation or locally invented match result.
4. Follow [the assembly and launch contract](changes/2026-12-24-start.md). Test in a fresh directory independent of the assessor's inputs. Keep per-session logs, cache, preferences and recordings out of the installed assets. Use a fresh installation for each recipe. Preserve old recordings, versions and build manifests to test changes.
5. Run both local and comparison tests. Record each attempted case, its inputs, any failure, endpoint and evidence quality. Never drop a recording from the denominator because its native verdict or inspector failed. For external use, require a separate release review of the complete package, license chain, terms, notices and relevant permissions.

### Map files

[Fields](atlas/fields.tsv) enumerates all 61 scenarios. Follow the [Atlas recipe](atlas/desktop/atlas.md), [Relay recipe](atlas/desktop/relay.md), [terrain encoding](atlas/desktop/terrain.md), [surface painting](atlas/desktop/painting.md), [materials](atlas/desktop/materials.tsv) and [terrain constants](atlas/desktop/terrain.json). These documents include the final construction details learned from the prototypes. The [independent reconstruction](atlas/reproduction/README.md) reports byte agreement on all 1,037 authored files. Use [the candidate reader](atlas/desktop/inspect.mjs) to test a separate implementation.

The [catalog](atlas/catalog.tsv) pairs each new design with a reference ID for comparisons. Scenario, save, script, elevation, texture and marker data belong to the new design. Capacity, field dimensions and aggregate deposit counts do not determine route, visibility, resource access, wreckage or line of fire. Do not label either set as the other. In [108 short trials](atlas/trials/sim-11/README.md) both rosters replayed their own scenarios. In the two-seat reference comparison all 54 initial state rows differed. Six checks differed at zero and the remaining 48 by beat 50.

### Models, movement and effects

Use [the binary and animation contract](reference/models.md), [lookup semantics](reference/model-queries.md), [footprints](reference/footprints.md), [construction](reference/construction.md) and [timing data](reference/timings.md) with the selected inventory. Each observed name has a consumer and a specific path and slot. Preserve required misses, integer selectors and special cases. Author original geometry and motion within the functional constraints.

| Component | Additional requirements |
| --- | --- |
| Wreckage and groups | [Author the one category](changes/2026-12-24-wreckage.md) and allow registration to insert the second. [Split group labels](changes/2026-12-24-children.md) come from child IDs. Do not recover original relative transforms. |
| Construction | [Early measurements](changes/2026-12-24-construction-results.md), [origins](changes/2026-12-26-construction-origin.md), [reach](changes/2026-12-26-ual0001-reach.md), [UEF](changes/2026-12-26-uef.md), [beam starts](changes/2026-12-26-beam-starts.md), [stationary adjustment](changes/2026-12-26-stationary-trim.md), [late motion](changes/2026-12-26-late-motion.md) and [T37](reference/fixtures/T37/README.md). Preserve unsuccessful alternatives in [T38](reference/fixtures/T38/README.md) and [T39](reference/fixtures/T39/README.md) only as diagnostics. |
| Weapon and transport joints | [Muzzle](changes/2026-12-24-muzzle.md), [combat](changes/2026-12-24-pair.md), [civilian mounts](changes/2026-12-26-civilian-mounts.md), [carrier](changes/2026-12-26-uaa0310.md), [keel](changes/2026-12-26-uaa0310-keel.md), [off-axis bearing](changes/2026-12-26-off-axis-bearing.md), [recoil](changes/2026-12-26-recoil-sleeve.md) and [trails](changes/2026-12-26-trails.md). |
| Longer Atlas games | [First four bindings](changes/2026-12-26-atlas-bindings.md), [projectile bindings](changes/2026-12-26-atlas-projectiles.md), [aircraft, walkers and ships](changes/2026-12-26-shoals.md), [next five effects](changes/2026-12-26-follow-on-effects.md). Require positive controls for subsequent calls even when the label seems predictable. |
| Additional measurements | [T42](changes/2026-12-26-atlas-continuation.md), [T45](changes/2026-12-26-second-sleeve.md), [T47](changes/2026-12-26-beacon-projectiles.md), [T46 and T48](changes/2026-12-26-terns.md), [T50](changes/2026-12-26-lacuna.md), [T46 A29](changes/2026-12-26-outer-rigs.md), [T53](changes/2026-12-26-lacuna-d09.md) and [T57](changes/2026-12-26-trails.md). Preserve the exact provider and trial linked by each observation. |
| Presentation | [Texture contract](reference/textures.md), [painting](changes/2026-12-26-paint.md), [lobby](changes/2026-12-26-lobby-art.md), [replay](changes/2026-12-26-replay-art.md) and [results](changes/2026-12-26-result-art.md). Use [the field material recipe](atlas/desktop/painting.md) where it applies. No new audio is enabled. |

The inventory fixes observed interfaces and header requirements. The separate design records specify the new geometry, motion and painted surfaces. The independent checker validated all 5,238 non-map files in sim-27. A checker passing a folder cannot establish parity at runtime. The [14-path override](reference/fixtures/T46/matches/README.md) changed a historical outcome. Keep that result separate from the later fresh games and from [the single-file D09 comparison](reference/fixtures/T53/matches/history.md).

The [sim-29 comparisons](reference/fixtures/T57/matches/findings.md) separate a change to A30 from an unchanged A14. [T59](reference/fixtures/T59/findings.md) and [T63](reference/fixtures/T63/findings.md) measure additional selectors. They describe requirements for a subsequent edition.

### Lobby and recording corrections

* [Vanilla](reference/fixtures/L03/README.md) means the supplied original executable and its normal initialization. The earlier FAF companion tests are separate. [Direct host and join](reference/fixtures/L03/lan.md) select an engine lobby. Pass just the scenario folder to the host. Supply the full virtual scenario filename to the independent map shortcut. The old [direct launch note](reference/direct.md) predates these results.
* Use two matching installations for [the loopback control](reference/fixtures/L04/README.md). Require actual admission, ordinary commands, an agreed end, results and both unedited recordings. Follow [timing](reference/fixtures/L04/timing.md) for the terminal statistics sample. The sample can precede game end. It is neither a replacement for the end event nor a sufficient replay bound.
* Follow [L03](reference/fixtures/L03/resume.md), [L09](reference/fixtures/L09/findings.md), [L10](reference/fixtures/L10/findings.md), [L11](reference/fixtures/L11/findings.md) and [L12](reference/fixtures/L12/findings.md) in order for the private vanilla LAN experiments. Both peers reported connectivity. The vanilla host later issued a slot assignment with a different structure from the same-build response. No compatible launch has occurred. Keep the executable identities, application checks, content and security settings intact. Do not infer a constant offset between protocol numbers.
* [Vanilla playback](reference/fixtures/L05/findings.md) refused a recording from scfa-re even on an installed map. A [visible vanilla skirmish](reference/fixtures/L05/reverse.md) produced a readable recording for the original client. Both scfa-re profiles stopped before beat zero. The [L08 inspector](reference/fixtures/L08/findings.md) independently verified the stream structure. None of the 12 stored reports proves cross-version agreement.
* The [recording audit](changes/2026-12-26-replay-audit.md) and [skirmish profile](changes/2026-12-26-skirmish-recordings.md) apply to the stated profiles only. See [P01](reference/fixtures/P01/recordings.md) for command sources, player order and native playback. A build receipt identifies the writer's installation. It does not establish the integrity of a recording.

## What the comparisons establish

[The fixed-input series](reference/fixtures/T25/findings.md) changes generated resources while retaining the earlier map and recording for private tests. On sim-14, both scheduled checks matched on all 54 short starts. Every published state matched on 19. The [isolated tree experiment](reference/fixtures/T29/findings.md) locates differences on the other 35. The [reclaim experiment](reference/fixtures/T28/findings.md) shows that model behavior can change gameplay. Among 229 option and opponent controls, 228 matched. These results use the stated 3840 rules and the pinned native reader.

Use [the long-game plan](reference/fixtures/T33/README.md), [reporting rules](reference/fixtures/T33/reporting.md), [timeout rules](reference/fixtures/T33/timeouts.md) and [server pacing experiment](reference/fixtures/T43/README.md) to distinguish four questions. Did a real game finish? Did every replay state and scheduled check match that live game? Did the command stream contain every expected report exactly once? Can another build reproduce the recording? A pass on one question cannot stand in for another. [T40](reference/fixtures/T40/matches/history.tsv) contains both matching and divergent historical runs.

In [T33](reference/fixtures/T33/findings.md) 50 of 54 recordings passed all report checks. In [T52](reference/fixtures/T52/findings.md) 45 passed. Both series reproduced all computed checks from their respective live games. Missing and extra reports account for the remaining failures. [T57](reference/fixtures/T57/matches/findings.md) shows why a new recording on an updated provider also needs a comparison with the previous recording.

The [25 ms repeats](reference/fixtures/T49/findings.md) cannot justify changing the default. One recording failed strict verification despite matching every live state. The [army result comparison](reference/fixtures/T51/README.md) adds a further question. Did the reader actually issue the end marker and each army's result? Use [T52](reference/fixtures/T52/README.md) for the next full series or [the optional outcome check](changes/2026-12-26-outcome-option.md) for an individual plan. Keep the native verdict even when this additional check succeeds.

Keep the current tree layout and walk. [T54](reference/fixtures/T54/findings.md) found a spacing change that restored seven nonmoving gaps but increased overall differences. [T55](reference/fixtures/T55/native-findings.md) found that altering the walk affected helper updates without a single recovered state or scheduled check.

## Reproduce structural checks

Run from this directory with Node 24. The installed content path is the candidate under test. The two excluded roots hold separately specified session and map files.

```powershell
node reference/audit.mjs
node inventory/catalog.mjs
node --test inventory/*.test.mjs atlas/desktop/*.test.mjs atlas/reproduction/*.test.mjs
node atlas/desktop/inspect.mjs ..\out\faf-game\content\maps
node inventory/check-generated.mjs ..\out\faf-game\content --exclude-root field --exclude-root maps
```

Passing these checks is a development milestone. Full compatibility still requires lawful equivalent input behavior for stock fields and all observed models, coverage of untested command, AI and configuration combinations, successful admission in both directions with unmodified peers, agreement of the entire game and genuine replay interchange.
