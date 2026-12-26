# Ten native defaults

The host in trials 28 and 29 returned the same ten direct fields through the public player constructor. This private host had SHA-256 `9615d082e91faebb03cbc0a688150c7d85c9cfae343d75629e2f21380b6558f2`. The known values were defaults of the local ruleset. They supply no measurements of the original game's code. The unmodified guest used its ordinary startup path.

| Field | Native default | Control guest on input |
| --- | --- | --- |
| Human | true | true |
| Civilian | false | false |
| Ready | false | false |
| AIPersonality | empty string | empty string |
| PlayerName | string different from South | matches South |
| Faction | 5 | 1 |
| PlayerColor | 1 | 1 |
| ArmyColor | 1 | 1 |
| StartSpot | 1 | 1 |
| Team | 1 | 1 |

The default table lacked OwnerID. The actual same-build guest supplied 22 fields. OwnerID matched the expected synthetic decimal string. It also supplied BadMap false, four known numeric fields, one known country string and five unclassified fields. Do not invent these for a different client.

The same-build guest was admitted as in L10. With the vanilla guest the two requests were left unhandled as specified. Both lists arrived each time. All four exits were zero and all accessibility deltas were zero. The [next trial](../L17/README.md) can compare native handling with and without those additional options.
