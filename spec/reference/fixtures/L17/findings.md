# The host received both operations and sent a rejection

Trials 30 and 31 used a private scfa-re program with SHA-256 `4e71f7608a4b5363036bc9e336a9eb016e519a183d040bb2eb25205feda354ad`. The control guest in 30 joined normally. The host reported player 1 in start 2 with faction 1 and delivered the same four application events as [L10](../L10/findings.md).

The host in 31 accepted the exact measured request types in order, constructed its ordinary defaults and reported receipt of SetAvailableMods and AddPlayer from the synthetic guest. No slot, player report or outbound GameInfo was observed. **The guest received unhandled type 101 and disconnected.** This type is Rejected in the public engine header `src/moho/net/MatchLobbyMsg.h`. It is distinct from every application-level message held in this experiment. Neither a mismatch of map data nor a particular missing option has been established as the reason for rejection. The guest saw the host list before the rejection. No corresponding guest list was reported at the host.

The [next diagnostic](../L18/README.md) concerns the ordinary reason for this rejection. Do not remove an admission rule. Both trials ended with zero exit statuses and no change to the accessibility shortcut settings.
