# Implementation handoff after revision 2

This addendum records the playable private provider and the acceptance evidence as of 28 December 2026. Keep the [revision 2 baseline](SPEC.md) intact. Use the more specific instructions below for later observations. Use the [current goal and acceptance criteria](GOAL.md). The [FAF 3840 scope change](changes/2026-12-26-faf-3840.md) retires experiments with the separate retail client.

**The data for the independent game can be reconstructed without the original installation. A developer still cannot reproduce all FAF 3840 behavior from these observations.** The [reconstruction](reproduction/README.md) produced all 6,276 files of the sim-24 provider. With 191 separately supplied runtime inputs it ran two recorded scenarios, and the two implementations exchanged four recordings. The [sim-30](reproduction/current.md), [sim-31](reproduction/sim-31.md) and [sim-32](reproduction/sim-32.md) rebuilds each reproduced all 6,276 files and verified an installation with the same 191 external inputs. Keep each result tied to its tested build. A replay difference identifies a missing behavior without necessarily explaining how to implement it.

[T93](reference/fixtures/T93/README.md) and [D11](reference/fixtures/D11/README.md)
supply the [optional sim-33 specification](paint/d11/edition.md).
The [independent rebuild](reproduction/sim-33.md) reproduces
6,295 generated files. [L31](reference/fixtures/L31/findings.md)
checks both desktop replays and the menu. [L32](reference/fixtures/L32/findings.md)
isolates a shared helper symptom. [T86](reference/fixtures/T86/findings.md)
measures 54 sim-32 games. [T100](reference/fixtures/T100/findings.md)
counts actual calls and [T101](reference/fixtures/T101/findings.md)
isolates one file on A29. [T102](reference/fixtures/T102/findings.md)
verifies a separate local exchange on sim-33.

[Sim-86](reproduction/sim-86.md) applies the [aircraft water impact](changes/2026-12-28-aircraft-impacts.md)
and [engineer attachment](changes/2026-12-28-engineer-attachments.md)
requirements. Compare the same 54 unmodified AI recordings on
both current readers. Track historical checksum errors and
unobserved ends separately in [T246](reference/fixtures/T246/method.md).

[Sim-85](reproduction/sim-85.md) applies the [defense and artillery controls](changes/2026-12-28-defenses-and-artillery.md).
All 257 focused recordings agree. The roster audit covers 1,648
launches and 170 beam impacts. A further 472 present named
paths lack a firing observation.

[Sim-84](reproduction/sim-84.md) uses the [aircraft and artillery controls](changes/2026-12-28-aircraft-and-artillery.md).
All 227 focused recordings agree. The expanded firing audit
checks 1,177 actual launches and 170 beam impacts.

[Sim-83](reproduction/sim-83.md) applies the [beam and launch controls](changes/2026-12-28-beams-and-bindings.md).
The 15 recovered recordings include both beam differences at
beat 5. The roster has one remaining named binding difference.

[Sim-82](reproduction/sim-82.md) applies the [air, naval and ground controls](changes/2026-12-28-air-sea-fire.md).
All 391 direct projectile origins agree. Both longer recordings
still match. The ordered survey has 116 remaining named differences.

[Sim-81](reproduction/sim-81.md) applies the [firing requirements](changes/2026-12-28-weapon-paths.md)
and resolves 19 named paths in the roster survey. The earliest
remaining contact difference is at beat 10 on two submarines.

[Sim-80](reproduction/sim-80.md) applies the [upgrade controls](changes/2026-12-28-structure-upgrades.md)
and adds the [V2.1 weapon audit](reference/fixtures/T223/method.md).
All six upgrades agree. The tactical launcher cases remain open.

[Sim-79](reproduction/sim-79.md) covers [all 40 tree groups](changes/2026-12-28-tree-families.md).
All 54 private starts, 4,104 states and 108 checks match through beat 75.

[Sim-78](reproduction/sim-78.md) applies the [evergreen registration rule](changes/2026-12-28-tree-creation.md).
Seven stock map starts recover with no new unequal states.

[Sim-77](reproduction/sim-77.md) adds [strategic launches and experimental activation](changes/2026-12-28-activation.md).
Four first shots and four field builds agree through their test limits.

[Sim-76](reproduction/sim-76.md) applies [mobile weapons, deployment and transport controls](changes/2026-12-28-mobile-weapons.md).
T03 and T07 match through game end. The original SCMP_012 remains a private T03 input.

[Sim-75](reproduction/sim-75.md) applies [commander target paths and six static firing layouts](changes/2026-12-28-weapon-targets.md).
T07 reaches its expected game end at beat 6,427.

[Sim-74](reproduction/sim-74.md) applies the [mobile weapon controls](changes/2026-12-28-mobile-aim.md)
to five light units and eight commanders. Keep the original pod
and beam branches active on their shared ancestors.

[Sim-73](reproduction/sim-73.md) applies the [vehicle measurements](changes/2026-12-28-vehicle-mounts.md)
to the UEF scout and tank. Check both aim paths against the
[launch samples](v2/data/vehicle-launches.tsv).

[Sim-72](reproduction/sim-72.md) applies [V2](v2/README.md) to
[four moving attachments](changes/2026-12-28-moving-attachments.md).
See the [measurement index](v2/evidence.md) for exact control
values, live observations and open coverage. The new
[measurement scope](changes/2026-12-28-simulation-attachments.md)
preserves earlier recipes for reproducing their editions.

[Sim-71](reproduction/sim-71.md) restores the [amphibious supports](changes/2026-12-28-waterline.md).
The first sinking effect now takes the same branch. All nine
native checks agree, including the three that differed after
the last torpedo disappeared.

[Sim-70](reproduction/sim-70.md) supplies nine [ground and naval batteries](changes/2026-12-28-ground-batteries.md).
The nine trials recover 2,375 states and 17,919 ordered entries.
The residual 78 states involve two Aeon guns. The naval trial
agrees on states but misses three checks.

[Sim-69](reproduction/sim-69.md) restores 19 missing [anti-air selectors](changes/2026-12-28-ground-anti-air.md).
All 30 checks agree across the six new recordings. Differing
states fall from 1,223 to four. The independent surfaces
include two guided hinges on UAB2304.

[Sim-68](reproduction/sim-68.md) changes [URL0402's fall](changes/2026-12-28-plume-origins.md).
A forward skid moves the four later plume launches. The last
differing state moves from 101 to 97 and check 100 agrees.
The test gains 35 ordered matches and loses seven.

[Sim-67](reproduction/sim-67.md) uses [bounded travel](changes/2026-12-28-passenger-travel.md)
on five passengers. UEL0301 matches all 421 states. The ten
boarding tests recover 1,514 states and 32 checks. URL0001
recovers 167 passenger entries but every check after 0 still
differs on that ride.

[Sim-66](reproduction/sim-66.md) corrects the [UEL0106 lift](changes/2026-12-28-bounded-lift.md).
The pickup recovers 362 states and seven checks. Only beats
56 through 58 differ. Both feet clear the ground throughout.

[Sim-65](reproduction/sim-65.md) changes the [XSL0401 walk](changes/2026-12-28-stationary-turn.md).
The left arm fires at 88 and 91 after the aircraft lands.
The landing test recovers 46 states, one check and 528 ordered
entries. Only the two ground projectile paths still differ.

[Sim-64](reproduction/sim-64.md) improves the [XRL0403 approach](changes/2026-12-28-diagonal-support.md).
The first difference moves from beat 56 to 55. The new walk
recovers three checks and 93 states on balance. All 20
projectiles disappear on their reference beats.

[Sim-63](reproduction/sim-63.md) couples [URL0001 support](changes/2026-12-28-commander-turn.md)
to lateral load. The beam error fell by 55% while walking.
The approach recovered one state. T07 ends 2,068 states sooner.

[Sim-62](reproduction/sim-62.md) changes the [UAL0303 suspension](changes/2026-12-28-support-transfer.md).
The new stroke restores 110 states, two checks and 892 ordered
entries on approach. The first projectile now appears at 97.

[Sim-61](reproduction/sim-61.md) gives URL0107 [four supports](changes/2026-12-28-paired-walk.md).
The torso turn restores 142 states, three checks and 1,593
ordered entries on approach. Five projectile histories differ.

[Sim-60](reproduction/sim-60.md) uses a [stabilized dock](changes/2026-12-28-support-balance.md)
on UEL0301. Moving pod error fell by 35% RMS. The same 217
entries still differ across the four ordinary recordings.

[Sim-59](reproduction/sim-59.md) separates the [engineer socket and arm](changes/2026-12-28-engineer-controls.md).
The model and build action recover 762 states and 16 checks on
two carriers. The water action also ran during construction.

[Sim-58](reproduction/sim-58.md) uses the [air transport controls](changes/2026-12-28-air-transport-bays.md)
to restore 3,192 states and 63 checks. Both passengers now
match on all six aircraft in this group.

[Sim-57](reproduction/sim-57.md) uses the [UEA0104 bay controls](changes/2026-12-28-transport-hooks.md)
to restore 761 states and 16 checks across two recordings. Both
the socket parents and the takeoff action affect attachment.

[Sim-56](reproduction/sim-56.md) supplies [moving passenger controls](changes/2026-12-28-moving-passengers.md)
for ten folds and seven release actions. A shared carrying height
recovers the last three differing release updates. Passenger
positions still differ in all ten recordings.

[Sim-55](reproduction/sim-55.md) applies the [passenger controls](changes/2026-12-28-passengers.md)
to eleven folds. The eight new sockets or corrections and the
constant parent controls recover 3,795 matching entries across
twelve rides. UEL0106 and XSL0202 still differ in motion.

[Sim-54](reproduction/sim-54.md) gives the [two smaller Cybran walkers](changes/2026-12-28-light-walkers.md)
separate support groups. Place the scout spinner on its own
support. Keep the XRL0302 socket under the stationary root.
The walk misses that socket by case and the fold binds it.

[Sim-53](reproduction/sim-53.md) restores [the experimental walkers](changes/2026-12-28-experimental-walkers.md).
Keep both grips on their own arms. Keep the Cybran barrel and exit
under the same gun. Check both falls and the contact counts on
the new controls. The moving weapons still diverge.

[Sim-52](reproduction/sim-52.md) adds [commander movement](changes/2026-12-28-commander-movement.md)
and construction controls. Keep the Cybran beam under its torso,
the UEF pods under their shoulders and the two Seraphim ankle
chains separate. Preserve the absent Seraphim head selector.

[Sim-51](reproduction/sim-51.md) separates the three DRL0204 rocket
outlets and gives [two four-legged walkers](changes/2026-12-28-cybran-walkers.md)
independent strides. Keep the XRL0404 model in its FAF package
and preserve the gap in the XRL0403 walk at slot 24. Start the
four existing falls at their body origins.

[Sim-50](reproduction/sim-50.md) changes [seven mobile gun platforms](changes/2026-12-28-line-walkers.md).
Keep the FAF UEL0303 walk and bind its piston and recoil joints.
Build the other six walks independently. Add the XSL0304 deployment
on its own clock, and apply the 18 existing fall displacements
and world rotations to the revised starting poses.

[Sim-49](reproduction/sim-49.md) replaces [two heavy walker models](changes/2026-12-28-heavy-walkers.md)
and one walk. Keep the FAF walk for XRL0305 and both launch
points. Give XSL0401 separate anti-air barrels and charge points.
Drive its independent walk with two leg bends and a separate
elbow solve. Use only whole-cycle motion statistics.

[Sim-48](reproduction/sim-48.md) changes [four support commanders](changes/2026-12-28-support-commanders.md)
and [four falls](changes/2026-12-28-walker-origins.md). Keep the
UEF engineering pod branch, the separate weapon and tool outlets
and the URL0301 ankle links. Use the independent leg solve and
full-cycle bounds. Preserve the UEL0106 and URL0106 fall offsets
relative to their new roots.

[Sim-47](reproduction/sim-47.md) revises [six walkers](changes/2026-12-28-walking-weapons.md)
with nine weapon outlets. Preserve the authored leg geometry while
freeing the shoulders and the turret supports. Use the independent
walks and aggregate motion constraints. Exclude original keyframes
and phase-by-phase pose data. Keep the earlier beam and pod controls.

[Sim-46](reproduction/sim-46.md) revises [four walking actions](changes/2026-12-28-walk-supports.md).
Keep the sim-45 meshes, legs and action timings. Use the new upper
controls for UAL0401, URL0001, UEL0301 and URL0402. Measure moving
points separately from replay agreement.

[Sim-45](reproduction/sim-45.md) restores [three interceptor sites](changes/2026-12-28-interceptor-sites.md)
and [six active weapons and their common land target](changes/2026-12-28-active-mounts.md).
Apply the ten model changes and two launcher actions on top of sim-44.
Preserve earlier controls, including the empty defense sites.

[Sim-44](reproduction/sim-44.md) adds [torpedo and interceptor ports](changes/2026-12-28-torpedo-defense.md)
and the deployed [strategic defense outlet](changes/2026-12-28-strategic-defense.md).
Apply these four model changes on top of sim-43. Preserve the door
action, the retained wakes and exhausts, and the genuine absent names.

[Sim-43](reproduction/sim-43.md) restores both layers of
[cruise fire](changes/2026-12-27-cruise-rack.md) and the
[attack submarine](changes/2026-12-28-submarine.md). Include the
[newly exercised action](reference/fixtures/T136/animation-timing.tsv)
and [six carrier targets](changes/2026-12-28-carrier-targets.md).
Keep the current forest. The [child correction](changes/2026-12-27-child-roots.md)
reproduced isolated control behavior but did not improve map starts.

[Sim-42](reproduction/sim-42.md) restores [oblique gate fire](changes/2026-12-27-gate-launch.md),
[counted missile launches](changes/2026-12-27-counted-launch.md)
and [commander gun placement](changes/2026-12-27-commander-frames.md).
Keep the full parent transforms and rebase the authored walks.
Five additional commander recordings match. The moving beams and
pods in T114 still differ.

[Sim-41](reproduction/sim-41.md) restores [carrier fire, torpedo drops and the submarine target](changes/2026-12-27-flight-weapons.md).
The installed reader recovered 1,402 states in seven attacks. The
prior 24 active cases and 19 carrier regressions still match.

[Sim-40](reproduction/sim-40.md) applies [two deployment speeds](changes/2026-12-27-two-speed.md)
and [turret projection](changes/2026-12-27-turret-projection.md) to
the last three cases below. Add [escort guns](changes/2026-12-27-escorts.md),
[battleship pivots](changes/2026-12-27-target-pivots.md),
[scout descent](changes/2026-12-27-scout.md) and the [aircraft controls](changes/2026-12-27-air-transport.md).
Both installed passes matched all 24 active recordings through their
caps. The separate creation test still differs from beat 12.

[Sim-39](reproduction/sim-39.md) corrects [sustained fire](changes/2026-12-27-firing-points.md),
[sinking](changes/2026-12-27-sinking.md), [XEA0306 cargo](changes/2026-12-27-cargo.md),
[URA0104](changes/2026-12-27-second-carrier.md) and [split pine children](changes/2026-12-27-split-pine.md).
The two carrier specifications take precedence over preliminary hook
assignments. Nine of twelve active cases agree throughout. Early shots
still differ in three. The four T114 results below are unchanged.

[Sim-38](reproduction/sim-38.md) extends the [frame specification](changes/2026-12-27-attachment-frames.md)
to [satellites and repair platforms](changes/2026-12-27-docking.md)
and the [engineer pod](changes/2026-12-27-engineering-pod.md). Use the
[relative playback correction](changes/2026-12-27-relative-playback.md)
for the lift interval and torso origin. Across the four short recordings
the installation restored 837 live entries relative to sim-37 and lost
none. Five moving objects still differ. The reference ship alone agreed
on the capped active test, including 140 hits and 14,260 damage.

The [sim-37 fourth beam](changes/2026-12-27-steady-tip.md) holds its
relative position under a one-step hull translation. [Two full passes](reproduction/sim-37.md)
restored 11 more live entries. At the reserved west heading, two
additional X components missed by 2⁻¹⁹. One of four recordings
matches throughout. The first divergence remains at beat 5.

The [sim-36 crossbar](changes/2026-12-27-crossbar.md) places both aft
firing points on one support. [Eight playbacks](reproduction/sim-36.md)
confirmed eleven more live matches on the first ship recording with
no lost matches. Only final4 agrees throughout the live comparison.

The [paired ship controls](changes/2026-12-27-aft-aim.md) enter the
[opt-in sim-35 build](reproduction/sim-35.md). They restore 54 live
updates and preserve damage in the active broadside test. Three
short recordings still diverge at beat 5.

The [seven creation bindings](changes/2026-12-27-creation-bindings.md)
add an explicit [sim-34 edition](reproduction/sim-34.md).
The [revision 3 contract](FAF3840.md) maintains the historical defaults
and distinguishes the native measurements needed for each goal.
[T96](reference/fixtures/T96/findings.md) tests whether a moving joint
can transmit a one-step difference to an attached entity and its recording.
[T104](reference/fixtures/T104/findings.md) records seven missing creation lookups on sim-32. The [sim-34 design](changes/2026-12-27-creation-bindings.md) is an opt-in candidate pending verification.

For the current research handoff see [STATE.md](STATE.md). The [T73 comparison](reference/fixtures/T73/findings.md) covers private producer timing on sim-30. [T89](reference/fixtures/T89/survey.md) covers all 54 short original-map starts, including five [isolation tests](reference/fixtures/T89/findings.md). [L30](reference/fixtures/L30/findings.md) records the two mixed local roles and the missed desktop fault. [T91](reference/fixtures/T91/timing.md) distinguishes prop updates, inventory changes and payment. [T97](reference/fixtures/T97/findings.md) separates scheduled removal from credit at check 250. [T99](reference/fixtures/T99/findings.md) tests the same distinction at 300. [T103](reference/fixtures/T103/findings.md) and [T105](reference/fixtures/T105/findings.md) test which erased object affects a check. [T98](reference/fixtures/T98/findings.md) confirms a cargo displacement and records a failed prediction at beat 9. These observations do not change the installed provider.

The [independent fields](reference/fixtures/T92/findings.md) and
[water study](reference/fixtures/T94/findings.md) separate effects
on the initial state, published views, navigation and checks. Use
[the binding results](reference/fixtures/T90/review.md) and
[the frame study](reference/fixtures/T95/findings.md) to test new
authored actors before changing the provider.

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
| Additional measurements | [T42](changes/2026-12-26-atlas-continuation.md), [T45](changes/2026-12-26-second-sleeve.md), [T47](changes/2026-12-26-beacon-projectiles.md), [T46 and T48](changes/2026-12-26-terns.md), [T50](changes/2026-12-26-lacuna.md), [T46 A29](changes/2026-12-26-outer-rigs.md), [T53](changes/2026-12-26-lacuna-d09.md), [T57](changes/2026-12-26-trails.md) and [T63 and T59](changes/2026-12-26-selector-inventory.md). Preserve the exact provider and trial linked by each observation. |
| Presentation | [Texture contract](reference/textures.md), [painting](changes/2026-12-26-paint.md), [lobby](changes/2026-12-26-lobby-art.md), [replay](changes/2026-12-26-replay-art.md) and [results](changes/2026-12-26-result-art.md). Use [the field material recipe](atlas/desktop/painting.md) where it applies. No new audio is enabled. |

The inventory fixes observed interfaces and header requirements. The separate design records specify the new geometry, motion and painted surfaces. The independent checker validated all 5,238 non-map files in sim-30. A checker passing a folder cannot establish parity at runtime. The [14-path override](reference/fixtures/T46/matches/README.md) changed a historical outcome. Keep that result separate from the later fresh games and from [the single-file D09 comparison](reference/fixtures/T53/matches/history.md).

The [sim-29 comparisons](reference/fixtures/T57/matches/findings.md) separate a change to A30 from an unchanged A14. [T59](reference/fixtures/T59/findings.md) and [T63](reference/fixtures/T63/findings.md) measure additional selectors. The [sim-30 design](changes/2026-12-26-attachment-points.md) assigns 20 names to 16 models. [T71](reference/fixtures/T71/attachments.md) resolves all 20 names while retaining the state and checksum differences.

The [two-model test](reference/fixtures/T74/findings.md) isolates the differences on the fourth T06 creation recording. Replacing only XSB2301 and UEA0001 reproduces sim-30’s changes to one disabled beam and two attached units. Restoring just those two inputs restores all five measured streams. The [procedure](reference/fixtures/T74/README.md) separates a model dependency from the identity of the affected entity. Repeat it when an entity’s own data appears unchanged.

[T75](reference/fixtures/T75/findings.md) tests two [independent attachment recipes](reference/fixtures/T75/recipes.md). C32 restores all five streams on final4. On eight previously untested placements it still misses three beam positions. Check every measured state, including intervals between scheduled checks.

[T76](reference/fixtures/T76/README.md) compares C12 with the same four recordings. It restores 620 updates through beat 60. For the remaining 2,169 updates the [substitution tests](reference/fixtures/T76/interventions.md) identify sufficient sets of model and motion inputs. A missing report on final3 concealed a computed difference at beat 50.

[T77](reference/fixtures/T77/findings.md) isolates the URB0304 launcher. The [three supports](reference/fixtures/T77/alternative.md) restore all 740 affected live projectile updates on the fixed field. Three projectiles still differ on an oblique placement. The [encoder check](reference/fixtures/T77/design.test.mjs) verifies all four trial designs and the unchanged visible geometry.

[T78](reference/fixtures/T78/stationary-findings.md) isolates controls on UEB0304, URB4201 and XRB2308. The three selected inputs matched the reference at the original positions and in [two new arrangements](reference/fixtures/T78/reserve-findings.md). Each test replaces one model. Keep those results separate from the combined provider.

[T79](reference/fixtures/T79/attribution.md) traced 60 effect errors in one full sim-30 match to five model and name pairs. [Sixteen control runs](reference/fixtures/T79/short.md) verified each requested name and slot on the FAF 3840 reference. Sim-30 missed each one. No original art or position enters the five measurements.

[Sim-31](changes/2026-12-26-launch-controls.md) changes six level-zero models. [T80](reference/fixtures/T80/findings.md) checks that installation against the original fixed scenarios. It restored 1,584 of 2,789 differing live updates. Final4 agreed in full twice. Three fields still diverge at beat 5. [T81](reference/fixtures/T81/findings.md) finished all 54 Atlas games on sim-31. Only 43 recordings passed. Army outcomes matched sim-30 despite different server states on 30 fields.

[T82](reference/fixtures/T82/flight-findings.md) isolates the UAA0310 carrier. The selected K07 assembly restored 375 ordered updates across five placements and [all 3,508 earlier differences](reference/fixtures/T82/regression-findings.md) across 19 startup and attack cases. Use the [complete rest orientation rule](changes/2026-12-26-full-frame.md) for those two independent controls. Combined provider and ordinary peer checks remain separate.

[Sim-32](reproduction/sim-32.md) combines those controls with the [five measured names](changes/2026-12-26-sim-32-inventory.md) and [transport hook relocation](changes/2026-12-26-effect-names.md). In [T85](reference/fixtures/T85/ordinary-findings.md) all earlier live matches stayed exact and 75 more matched. The remaining 1,130 live differences span three recordings. The [five runtime lookups](reference/fixtures/T85/lookup-findings.md) matched the measured slots. The [full-capacity plan](reference/fixtures/T86/README.md) checks the installation separately on the 54 independent fields.

[T84](reference/fixtures/T84/rg-findings.md) isolates the effect of a walk on two delayed build orders. Changing only the walk reproduced all 630 short-delay helper differences. All 642 long-delay updates agreed. The primary beam differed on both schedules. Preserve order timing while investigating the remaining movement cases.

[T83](reference/fixtures/T83/findings.md) rules out a single translation on one existing ship control and [constant rotations](reference/fixtures/T83/direction.md) on all four under the measured pitch. The [T84 stationary tests](reference/fixtures/T84/settled-findings.md) separate the idle and moving phases for two walkers. The [URL0402](reference/fixtures/T84/location-findings.md) and [UAL0401](reference/fixtures/T84/head-findings.md) changes improved position agreement without restoring a single update. Keep the earlier designs.

[T87](reference/fixtures/T87/README.md) partitions all 971 remaining live differences on final1. [T88](reference/fixtures/T88/findings.md) verifies the 288 open live comparisons directly. Changing the three authored animation tracks to identity values retained all 971 differences. Preserve the active project clips.

The [controller test](reference/fixtures/T90/README.md) separates held animation samples from disabled bindings. The [native trials](reference/fixtures/T90/review.md) tested those predictions after the first clock failed. Use [T89](reference/fixtures/T89/README.md) to retest the [grouped-prop explanation](reference/fixtures/T29/findings.md) with one original map at a time.

### Lobby and recording corrections

[L29](reference/fixtures/L29/findings.md) reproduced all four L27 recordings in sim-32 with the single original map folder. The [live follow-up](reference/fixtures/L30/findings.md) finished both roles with the same dependency and unresolved desktop warnings. These tests use private profiles.

* Target an unmodified FAF 3840 installation with original game data. The [private LAN procedure](reference/fixtures/L04/README.md) takes the scenario folder for hosting. Supply the full virtual scenario filename to the independent map shortcut. This corrects the older [direct launch note](reference/direct.md).
* Use two matching installations for [the loopback control](reference/fixtures/L04/README.md). Require actual admission, ordinary commands, an agreed end, results and both unedited recordings. Follow [timing](reference/fixtures/L04/timing.md) for the terminal statistics sample. The sample can precede game end. It is neither a replacement for the end event nor a sufficient replay bound.
* In the [local adapter observation](reference/fixtures/L01/adapter.md), two seats filled without a verified match. [L02](reference/fixtures/L02/README.md) used the installed FAF 3840 peer. The original-data control on scmp_012 agreed through beat 100 and stopped at the cap. On Relay Plain the first provider desynchronized at 50. Its successor finished as host and guest with six matching checks in each match. Both finishes required an extra map on the installed side. [The adapter review](reference/fixtures/L02/ice.md) explains why this does not verify the FAF service.
* For the two L02 matches the [native recordings](reference/fixtures/L02/recordings.tsv) had identical command regions within each pair. The independent reader agreed on every [published state](reference/fixtures/L02/states.tsv) through ticks 263 and 267 respectively. The installed peer played the other writer's recordings to the results. Its exact terminal ticks and internal states remain unmeasured. Require untouched recordings from both ordinary lobby roles to pass S5.
* In [L27](reference/fixtures/L27/findings.md) the installed FAF 3840 client and x64 desktop used only reference data under the same rules, with no peer-feature override. Both host directions completed SCMP_012, and both desktops read the other writer's recording to results in each game. The [paired recording check](reference/fixtures/L27/compare.md) verifies this specific controller setup. It cannot establish a native service session, a complete live-state comparison or standalone compatibility.
* [L28](reference/fixtures/L28/README.md) distinguishes process selection, a legacy adapter, a local game and a service assignment. [All 38 typed messages](reference/fixtures/L28/transcripts.md) from the two L27 games pass the offline check. Both games used automatic mode 1. Custom mode 0 and an admitted FAF 3840 service game remain open.
* The [recording audit](changes/2026-12-26-replay-audit.md) and [skirmish profile](changes/2026-12-26-skirmish-recordings.md) apply to the stated profiles only. See [P01](reference/fixtures/P01/recordings.md) for command sources, player order and native playback. A build receipt identifies the writer's installation. It does not establish the integrity of a recording.

## What the comparisons establish

[The fixed-input series](reference/fixtures/T25/findings.md) changes generated resources while retaining the earlier map and recording for private tests. On sim-14, both scheduled checks matched on all 54 short starts. Every published state matched on 19. The [isolated tree experiment](reference/fixtures/T29/findings.md) locates differences on the other 35. The [reclaim experiment](reference/fixtures/T28/findings.md) shows that model behavior can change gameplay. The [alternative group spacing](reference/fixtures/T70/findings.md) did not correct any previously different sequence on the [20 historical tests](reference/fixtures/T72/findings.md). Keep the current spacing. Among 229 option and opponent controls, 228 matched. These results use the stated 3840 rules and the pinned native reader.

Use [the long-game plan](reference/fixtures/T33/README.md), [reporting rules](reference/fixtures/T33/reporting.md), [timeout rules](reference/fixtures/T33/timeouts.md) and [server pacing experiment](reference/fixtures/T43/README.md) to distinguish four questions. Did a real game finish? Did every replay state and scheduled check match that live game? Did the command stream contain every expected report exactly once? Can another build reproduce the recording? A pass on one question cannot stand in for another. [T40](reference/fixtures/T40/matches/history.tsv) contains both matching and divergent historical runs.

In [T33](reference/fixtures/T33/findings.md) 50 of 54 recordings passed all report checks. In [T52](reference/fixtures/T52/findings.md) 45 passed. In [T71](reference/fixtures/T71/findings.md) 44 passed and all 277 army results agreed. Five fields changed their end beat between sim-26 and sim-30. A29 also changed winner. All three series reproduced every computed check from their respective live games. Missing and extra reports account for the remaining failures. [T69](reference/fixtures/T69/findings.md) traced missing and extra reports to when the producer stops and tested an [optional recorder change](reference/fixtures/T69/integration.md) at seven fixed stops and one natural end. All eight trials with the change passed. Five of the sixteen controls failed. Keep the standard engine and the experimental results separate. [T57](reference/fixtures/T57/matches/findings.md) shows why a new recording on an updated provider also needs a comparison with the previous recording.

The [25 ms repeats](reference/fixtures/T49/findings.md) cannot justify changing the default. One recording failed strict verification despite matching every live state. The [army result comparison](reference/fixtures/T51/README.md) adds a further question. Did the reader actually issue the end marker and each army's result? Use [T52](reference/fixtures/T52/README.md) for the next full series or [the optional outcome check](changes/2026-12-26-outcome-option.md) for an individual plan. Keep the native verdict even when this additional check succeeds.

Keep the current tree layout and walk. [T54](reference/fixtures/T54/findings.md) found a spacing change that restored seven nonmoving gaps but increased overall differences. [T55](reference/fixtures/T55/native-findings.md) found that altering the walk affected helper updates without a single recovered state or scheduled check.

The [adjacency review](reference/fixtures/T61/findings.md), [pair trials](reference/fixtures/T62/findings.md) and [observed contacts](reference/fixtures/T64/findings.md) cover different windows of construction. The [ordinary builder](reference/fixtures/T65/findings.md) and [29 placement controls](reference/fixtures/T68/findings.md) demonstrate changes to resource rates at completion. The isolated builds did not reproduce the earlier error. The [timing repeats](reference/fixtures/T60/findings.md) also leave two late reports unresolved.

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
