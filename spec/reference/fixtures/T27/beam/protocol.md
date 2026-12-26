# T27.4 synthetic beam comparison

Test whether replacing only the URL0001 level-zero model changes the first active beam update. Keep the rules, replay and army view fixed. A changed beam with an unchanged commander at the same beat establishes a model dependency in this test. If a control differs or the expected provider is absent, set that trial aside.

## Inputs

Use the four T07 Relay Plain files whose hashes match the project pins. Give each private variant its own mount. Replace all 257 by 257 terrain samples with a constant or a gentle plane. Set marker heights to the same function. Keep water off. Reuse T09 initialization and give the second player faction 3. Use two easy AIs on teams 2 and 3, seed 11843080, sandbox, T01 defaults, speed argument 10, no listener and no user mods.

1. Repeat T09 as a calibration, including its original move and beat 136 stop. Check the existing rows separately.
2. Let ordinary initialization place the second commander. Test an unmodified start and fresh marker placements, including near an edge. Leave the unit alone for at least the first 50 beats in these tests. Distinguish AI actions from stationary observations by comparing actual unit updates.
3. Vary the delay before the first Warp, including an immediate placement. Vary position from near the origin to the far side of the field. Include fractional coordinates, axis headings, arbitrary angles and both signs of the quaternion. Space placements apart to distinguish the change from a settled observation. Use some fields with raised ground and a gradient. Include a short move after the last placement. For the move retain only a few falsification samples.
4. Reserve separate unseen inputs before testing any proposed change. Keep their values and results out of the training files.

## Observations

The server records each live reference. Replay each stream in a fresh native reader at focus -1 and a fresh packet observer at the same focus. Repeat both readers with only the generated model mounted above the reference. Check the loaded path using the native disk trace. Compare all 5,334 registry entries. Require every live state from beat 0 to the requested stop and every scheduled check at multiples of 50. Record shutdown packets separately. Require the clean and instrumented readers to agree within each arm. Compare the reference arm to live before releasing any row. Count all model differences against the full live interval, including those outside the selected samples. Preserve failed cases.

The only disclosed measurement is a public world transform for unit 00100000 or collision beam 50100000 on a synthetic field. Each row contains the trial, beat, phase, arm, entity ID and decimal x, y, z, qw, qx, qy, qz in packet order. Compare the round-tripped binary32 components exactly, including signs. Do not fill gaps from a previous packet. A missing update is different from a published zero. Use the first beam update away from its initial origin as the first active observation. Use each trial's observed transition beat when labeling script actions.

This protocol measures a functional effect on game state. Do not query asset contents, hidden transforms or animation data. The synthetic results cannot establish the behavior of unobserved games.
