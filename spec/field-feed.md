# High Plain telemetry and controls

The scenario writes ordered plain text through LOG on both peers. Each line begins with `HP `, following any engine prefix. Tokens are separated by one space. All values are decimal integers. Round world positions, HP and resource levels to the nearest integer, with negative positions clamped. Multiply incomes per second by ten before rounding. Use negative one for absent targets. Army IDs run from 1 to 16. Entity IDs include zero. Teams are 2 and 3, with 0 for a simultaneous loss.

Each game starts with 16 roster records, sorted by role. Times are engine ticks. Unavailable costs and times are zero. Emit an order record on each accepted map callback. Report native moves through the driver's order log.

```text
HP R role mass energy duration tier
HP O tick source op option count target x z
```

Write a whole frame at tick 5, on multiples of 10 thereafter and once at the end, avoiding duplicate ticks. Emit the 16 armies in seat order, then batches of at most 8 units, then batches of at most 7 shots and impacts since the last frame. Each batch repeats its record with no extra separators. End each frame with its exact counts. Produce no empty batches. After the final frame emit a single END record. These lines show one record per batch.

```text
HP F tick seed
HP A army team alive auto tier mass energy massRate energyRate spentMass spentEnergy built lost kills
HP U id army role x z hp maxHp seen target queueLength queueHead readyTick
HP S tick sourceId targetId role originX originZ targetX targetZ damage flightTicks team
HP I tick sourceId targetId role originX originZ targetX targetZ damage flightTicks team
HP Z tick unitCount shotCount impactCount
HP END tick winner
```

`alive`, `auto` and `seen` are 0 or 1. The last indicates current enemy visibility. Report live units only. `queueHead` is a role or zero. `readyTick` is the next completion tick or zero. `built` counts paid completions. Include defeated armies' final cumulative totals.

## Local web interface

Host a token-protected seat using relative URLs. Serve `index.html` at the root, `field.js`, `field.css`, `highplain.png` and `highplain.json`. The latter two are the generated map and its 2048-unit layout. Respect the same origin, token and host checks as the existing controller.

Return the following JSON object at `GET state`. Arrays contain numbers in exactly the field order above with the HP and tag removed. Batches are split into records. `roster` contains R records, `armies` contains A records, `units` contains U records. Include at least the previous two seconds of combat when available. Deduplicate by tick and event order when animating. Use these values while starting up.

```json
{"phase":"loading","seat":1,"mode":"duel","tick":0,"seed":436,"pace":100,"winner":null,
 "roster":[],"armies":[],"units":[],"shots":[],"impacts":[],"message":""}
```

`phase` progresses through loading, live, verifying, verified or failed. Winner is null until a result. Seat 1 is west and 2 east. Modes are `duel`, `solo` (west human), and `bots`. Pace is milliseconds per tick. Spectators in bots mode see everything. In a player view withhold enemy resources, orders, invisible units and unseen activity. Redact private enemy data with -1, retaining army ID, team, defeat status and publicly observed entity state.

Send `POST order` with JSON body. Op, option and IDs are integers, x and z are finite numbers in [0,2048]. Include only owned IDs in a selection, up to 128. Validate ownership before dispatch. Use the [operation table](field.md). Allow unlimited successive orders within a reasonable input rate. Return HTTP 200 or 202 and `{"ok":true}` for an accepted order or an appropriate 4xx with `{"error":"message"}`. Dispatch is not proof of execution.

```json
{"op":0,"ids":[0,1],"x":610,"z":192,"target":-1,"option":0}
```

Keep both players’ web servers local to their respective machine. Never stream the other peer’s state to the simulation. Store raw logs, recordings and native game outputs only locally.
