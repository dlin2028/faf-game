# T361 | Simulation API for T362

Checked against scfa-re 3478e1617c8d20e97d5ec1789c58b70ebf759406
simulation bindings and the 3840 structure upgrade dispatch.
These are interface checks. No new native run is implied.

| Call or property | Contract |
| --- | --- |
| GetArmyBrain(index) | Army brain. Use numeric army index 1. |
| brain:GiveStorage(kind, amount) | String MASS or ENERGY, numeric amount. Replaces the entire extra storage pair, zeroing the other lane. No result. |
| brain:GiveResource(kind, amount) | Same arguments. Adds amount to the named current bank. No result. |
| brain:GetEconomyStored(kind) | Number of stored units. |
| IssueUpgrade(units, targetId) | One-element table containing the live source, lowercase blueprint ID string. No result. Check acceptance independently. |
| unit:SetPaused(value) | Boolean. No result. |
| unit:IsPaused() | Boolean. |
| unit:GetBuildRate() | Number. |
| unit:GetFocusUnit() | Focus Unit or nil. |
| focus:GetFractionComplete() | Number. Record independently of animation time. |
| unit:IsUnitState(name) | Boolean for Upgrading, Diving or Surfacing. |
| source.AnimatorUpgradeManip | The active source animator after upgrade setup. May be unavailable or stale after failure. Only query a live handle while upgrading. |
| animator:GetAnimationTime(), animator:GetAnimationDuration() | Numeric seconds. Duration zero with no clip. |
| animator:GetAnimationFraction(), animator:GetRate() | Numeric elapsed fraction and signed rate. The fraction is elapsed time divided by duration, or zero when duration is nonpositive. |
| unit:IsIntelEnabled('Sonar'), unit:GetIntelRadius('Sonar') | Boolean and numeric radius respectively. Require an initialized intel manager. |
| unit:GetCommandQueue() | Ordered 1-based array of rows. Numeric commandType equals 3 for Dive and 27 for Upgrade. Optional blueprintId and targetId are strings. Record values immediately. |
| unit:GetCurrentLayer() | Layer string. Check Water and Sub on XSB3202. |

For funding, give ENERGY storage once, then deposit ENERGY. Maintain
MASS by periodic resource grants within the existing store, sampled
on the same deterministic ticks on both runs. Confirm actual balances
and absence of stalls. Two successive storage grants erase the first
extra lane. Preserve the ordinary source and replacement consumption.

Observe the replacement queue separately from its physical movement.
A transient Dive order may finish between observations. A layer
transition alone does not establish an observed order. Do not rely
on user-interface-only GetIsSubmerged in the simulation.
