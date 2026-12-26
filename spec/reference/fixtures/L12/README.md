# L12 · Ask the vanilla host for an unassigned seat

The [two schemas](../L11/findings.md) cover the normal join of a single human. Test only that operation. The [L09 setup](../L09/dispatch.md) and all L10 privacy and process limits remain in force. Keep the installed client, its ordinary data and every engine check intact. No selection or game start, ready declaration, content download, service contact, impersonation or modification to saved user settings is part of the trial.

## Preconditions

1. Repeat the passive vanilla guest test. Compare RequestedPlayerName only to the expected human name South, without capturing the original text. Require exact root fields, 99 bytes, true Human, RequestedSlot −1 and RequestedFaction 5. Before continuing also confirm the 234-byte availability table, ordinary five string to boolean entries, both peer memberships and no additional participants. Do not deliver the requests in this direction.
2. Repeat the passive sim-29 guest against an ordinary sim-29 host. Check the 47 and 372 byte messages in the outgoing native handler. Require the earlier 107 event order and counts, name, empty Mods table, PlayerOptions name, Human true, Ready false, default StartSpot 1, Faction 1, and the measured owner field type. Stop on any other event, extra receiver or different shape. Keep this measurement separate from the mixed trial. Confirm that the same ordinary lobby still works with the observation code present.

## Outgoing operation

After both controls, opt in only for the sim-29 guest to a vanilla host at SCMP_012. One fresh process handles just one attempt, one guest and one directly connected host. Permit only the two initial automatic messages from that fixture, addressed to the established host at 0 after the welcome assigned 1. Test a human asking for any open seat. Use the lobby name of the actual sender. Do not claim any available content on the guest's behalf. The announcement must describe its actual empty mod set. Preserve the actual selected faction. Use these two **operations** in order, in the native engine's normal binary table encoding. Table key order is immaterial.

| Event | Message | Fields beyond the string Type |
| --- | --- | --- |
| SetAvailableMods | 159 | Mods is the same empty table supplied by the local application. |
| AddPlayer | 159 | RequestedPlayerName is the same synthetic guest name from the original request. RequestedFaction is the selected numeric faction 1. Human is true. RequestedSlot is numeric −1, the observed open-seat request. |

Validate output by independently parsing it. No source request or transmitted table contains an altered version, scenario, digest, machine identifier or readiness state. The receiver assigns the actual seat. The richer local UI data has no established wire representation in the vanilla initial request. Do not use this operation for custom preferences, observers, mods, public services or saved profiles.

## Results to collect

Observe the normal host's reaction. Record only the two known event matches, refusal or next messages and explicit native seat evidence, if present. Classify the host response passively with the bounded L10 recognition of five event names and root tokens. Keep other events anonymous. Do not deliver responses on new message numbers. Neither sending a request nor a reply of the right size establishes admission. Require native evidence of a seat and matching options on both sides before a two-sided claim. Do not progress to ready or a game while data, rules and versions differ.
