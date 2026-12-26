# Seat choices on initial entry

Trials 15 and 16 ran the private observer with SHA-256 `a13780f75a1579da4af4076eebf9607ae86aff69f564ba713676c5f8b67941eb`. It used the fixed [probe dictionary](fields.tsv), the L10 limits and synthetic tests for late event keys, wrong booleans, different names, negative slots, numeric fields outside the measurement set and absent values. The order, lengths, root field counts, peer lists and unhandled types agreed with [L10](../L10/shapes.tsv). Both pairs exited normally with no change in accessibility settings.

## Guest using sim-29

An availability request included a name matching South and an empty Mods table. The player request contained a PlayerOptions table with 22 entries. Thirteen direct key names matched. PlayerName matched South. Human was true and Ready was false. StartSpot, PlayerColor, ArmyColor and Faction were each 1. Team was numeric. BadMap and Civilian were booleans. AIPersonality, OwnerID and Country were strings. The remaining nine keys were outside the probe list. Those nine entries have no assigned interpretation. The ordinary sim-29 host in trial 13 announced the guest in slot 2 with faction 1 despite the default StartSpot of 1.

## Guest using vanilla

The Mods table had five entries, each a string key with a boolean value. The complete player request had these fields.

| Key | Type | Observation |
| --- | --- | --- |
| Type | string | AddPlayer |
| RequestedPlayerName | string | Only the type was measured. |
| RequestedFaction | binary32 | 5 |
| Human | boolean | true |
| RequestedSlot | binary32 | −1 |

The guest connected to a two-seat lobby with only the host present. A free-slot request is the hypothesis to test for −1. This observation alone says nothing about an explicit request to reserve a start or a custom slot. The [guest trial](../L12/README.md) must confirm the name before using this operation.
