# Offline results · FAF 3840

## Decision

The next useful compatibility check is the two-role, direct local
custom-lobby trial in [the control plan](contract.md), subject to
verified authorization and network isolation. It would test the game
interfaces and peer agreement. The ordinary supplied executable
decorator selects the original executable for ordinary FAF. No reviewed
route demonstrates that the genuine unchanged client selects an
alternate engine for an admitted 3840 session.

[L27](../L27/findings.md) completed two automatic local games with
original data. Its controller explicitly requested automatic mode 1.
The [screened transcript check](transcripts.md) preserves that distinction.

Two questions remain. First, can this pair with original
game data finish a custom game in both directions, under ordinary
negotiation, and agree throughout? Second, does an authorized deployment
support that actual launch through the genuine client and service?
Neither question is settled by local synthetic tests. Any further
service work would require independent authorization. The custom trial
remains a proposal.

## Reproduce the offline checks

Run in this directory with Node.js 24. No dependencies are installed.

    node --max-old-space-size=96 --test --test-concurrency=1 interfaces.test.mjs wire.test.mjs

The check on Node.js 24.24.0 passed all 14 test groups. Ten cover the
application and local evidence in `interfaces.test.mjs`. Four cover
the synthetic byte boundaries in `wire.test.mjs`. These 14 synthetic tests have no dependency on a running game.

| Surface | What the offline examples establish |
| --- | --- |
| Executable selection | With the ordinary init classification, a compatible sibling alone never changes the decorator's selection. The separate app route needs distinct request, assignment and revision checks. |
| Adapter control | The two-player offer bit is on one client RPC. The typed game and Lua callback boundaries carry different shapes. |
| Launcher framing | Hand-authored input decodes identically at every split and in a single chunk. Incomplete or malformed observations fail before returning any rows. A synthetic Test command exercises primitive encodings only. |
| Custom trial | Both candidate roles and different orderings within each step are represented. Independent readiness, both starts, matching decisive outcomes and paired reports are required. The automatic mode retains a separate classification. |
| Evidence failure | A single-seat apparent win, a three-report prefix, a lost peer, a missing scheduled pair or a forced version fails. Removing or duplicating any of the 23 projected events fails. |

The example stops at beat 225 with five paired equality observations
at 0, 50, 100, 150 and 200. These are **invented test values**.
No game, network, file inventory, account or recording was involved.
Assertions operate on supplied classifications and booleans.
They do not attest binaries, authenticate a sender, verify a signature,
measure a game, compare raw simulation state or establish ICE connectivity.
