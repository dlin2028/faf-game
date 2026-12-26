# T62 · Resource flow around adjacent structures

The [warning census](../T61/README.md) identifies failed OnAdjacentTo and OnNotAdjacentTo callbacks. The warning gives the callback target, not both occupants. Test the behavior with known occupants on our own provider before proposing a change. Use no reference client, archive, original map or external network.

## Common setup

Use the pinned [sim-29](../../../forms/sim-29/edition.json) installation, the same server and reader as [T52](../T52/README.md), and a private copy of the project's T06 final1 synthetic field and one-army configuration. Use seed 9821, speed 10, an isolated profile for each process, and the unchanged commander on its own starting area. Mount the private test map only for this experiment. Keep other files identical to the provider. Give the scenario its own initialization and reporting code. No change to game rules, callback handling, engine, checks, unit tables or command stream. A probe runs from a new directory. Preserve failures. Use the ordinary native access, registry and state checks and a safety timeout of 180 seconds per process. Do not load any other map. Save and pin the recording after a normal server close, then run a fresh reader at focus −1.

## Survey

At beat 5 create each of UEB0101, UEB1101, UEB1102, UEB1103, UEB1105, UEB1106, UEB1201, UEB1301, UEB4202 and UEB5101 in a separate flat area with ample clearance. All are registered T06 actors. Use CreateUnitHPR, surface height, army 1, no rotation and the native skirmish script APIs. Measure only unit type, layer, life, health, completion, requested and observed coordinates, resource production and consumption rates, numeric entity identifier availability and the functional placement footprint required for the next test. Do not export underlying tables or other content. Sample before and after stabilization. Record any construction, removal or consumption change caused by unrelated AI activity. Where useful, repeat a short test without the test structures to bound baseline warnings.

## Controlled pairs

Use the measured footprint to specify each placement before testing. Compare a shared side with a deliberate gap of at least two world units. Match the coordinates and all other choices as closely as the placement grid permits. Test the two creation orders. Observe both occupants and a neighboring field with no second occupant. Include an economic pair in which a measurable transfer or multiplier is expected. Separate active consumption from idle production. After recording a stable interval remove exactly the second occupant and observe whether the first occupant returns to baseline. Keep the diagnostic identity of each occupant separate from the requested coordinates and human descriptions.

Preserve all callback failures by target and phase. Pin their classification to the measured interval. A failure in one of many simultaneous pairs alone cannot identify the other participant. For a positive failure repeat with the pair alone and an empty-area control. Separate an error logged at shutdown from one while the match is running. Report every divergence in states, computed checks and recording coverage independently of the resource result. Do not infer a cause from names. Do not modify the engine or use a scripting workaround on the strength of a warning alone.

## Deliverables

The handoff must include a reproducible recipe, all tested pair choices, case and package pins, observations at the specified ticks, warning and state summaries, controls and machine checks that reject missing observations or a false positive. Only project-authored scenario code and screened functional observations may enter the [evidence tree](../../rights.md). No user paths, raw native logs, private recordings or generated installations.
