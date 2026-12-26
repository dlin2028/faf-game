# Model requests from full Atlas matches

[T35](../reference/fixtures/T35/README.md) distinguishes the natural consumer of a name from the independent test of its index. Supply the exact measured hits from the main model-queries table, then its a06, a09 and a10 supplements after T32. The same name on another actor does not confer a binding. Keep earlier misses and roles. Require one name per index and one index per name in each model.

## Four initial bindings

The coordinates are new design choices for the existing independent shapes. Each is an absolute rest center expressed as a fraction of the corresponding T05 envelope. Preserve binary32 rounding of scaled coordinates followed by binary32 parent-relative displacements. Do not change a native rate, limit or script. Every detail level that includes the slot shares the same slot and parent.

| Actor | Call | Slot | Parent | X | Y | Z |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [UEL0205](../reference/fixtures/T35/findings.md) | CreateSlider | 3 | 2 | 0 | 0.678 | 0.2722 |
| [XAA0202](../reference/fixtures/T35/a06.md) | CreateTrail | 14 | 0 | −0.48 | 0 | −0.28 |
| [UEB2304](../reference/fixtures/T35/a09.md) | CreateAttachedEmitter | 6 | 3 | 0 | 0.768 | 0.48 |
| [XSB2104](../reference/fixtures/T35/a10.md) | CreateAttachedEmitter | 4 | 3 | 0 | 0.768 | 0.482 |

On UEL0205 the sliding sleeve is at 58 percent of the distance between the barrel pivot and the opening. Make slot 8 a child of 3 and preserve its endpoint (0, 0.678, 0.457). Keep the existing yaw pivot at 1, pitch at 2 and the armored housing fixed to 2. Bind the inner bore, front collar and light to the sleeve. The sleeve's longitudinal position is the junction with the existing housing. Use the native manipulator for the actual displacement.

For XAA0202 use the existing outer trail anchor rule. Keep the exhaust, single weapon and all flight motion unchanged. The two attached emitters belong at the ends of the existing forward bores. Neither adds a new bore or aiming axis. Keep XSB2104's distinct aim selector at 6.

## Checks

Read both the numerical and named bindings with an independent decoder. Check parent edges, physical extent, unchanged aim references, vertices owned by both moving and stationary parts, and existing selector successes and failures. Confirm that only affected model files change. Replay the unchanged cases first with only the indicated file changes over the older provider and then through the assembled build. Record actual reads and errors, newly reached requests, each changed interval and the game result. A new absence of an error is inconclusive if the action never occurred. Repeat in fresh play and verify each recording independently.
