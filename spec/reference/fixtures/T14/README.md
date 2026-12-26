# T14 · Commander target selection and recoil

Use [targets.tsv](targets.tsv) for the ordered input to the native targeting routine. Match the exact case of each selector. The order column is one-based for the Lua array. The index column is zero-based for the model. A dash in the index column is an observed negative result. The prior column gives the resolution on the initial replacement (sim-3). The slider row is a separate recoil request. Do not add it to the target array. [model-queries.tsv](model-queries.tsv) is the same data in [query table](../../model-queries.md) form for a provider.

In the pinned engine, see `src/moho/unit/core/UnitBuildQueries.inl`, `Unit::GetTargetPoint`. Leave this code and the rule packages unchanged. A nonnegative choice is a zero-based **array position**, limited to the last available position. Resolve its named slot on the target model, then use that bone's world position. A failed lookup uses the unresolved index in the normal transform call. Do not omit a failed entry and renumber the others. An empty array falls through to the unit's -1 anchor. An explicitly negative request with TargetPointCollisionCentre enabled takes the entity's collision-offset anchor instead. Without that switch the negative request uses the unit's -1 anchor. Neither the model index alone nor the position of a different slot specifies the world position of a valid target. Test motion, retargeting and later hits separately.

## Reproduce the lookup

Use the four stationary `attack1` through `attack4` scenes from [T11](../T11/README.md). Replay the same recording for each side. In the observation copy of the scenario, immediately before the shooter fire-state call, run the following read-only checks.

```lua
local slots = shooter:GetBlueprint().AI.TargetBones or {}
LOG('TARGET_COUNT ' .. table.getn(slots))
for i, selector in ipairs(slots) do
    LOG('TARGET_LOOKUP ' .. i .. ' ' .. selector .. ' ' .. tostring(shooter:IsValidBone(selector)))
end
```

For attack2 also check `shooter:IsValidBone('Right_Turret_Barrel')` separately. The [late-game test](../../../changes/2026-12-24-late-queries.md) requested this name. Limit the native observer to the named queries. Join on actor, model, API, argument, input type and selector. Require each repeated observation to agree and match the logged validity. Verify all checks, published states, army-0 view and entry digests through beat 110 against the unobserved replay **under the same provider**. In these eight comparisons all four streams agreed during the live interval. A first comparison requiring identical post-stop tails failed. Some readers emitted one extra view after the stop. Do not include those tails in live measurements.

There were 25 target requests and one slider request. The replacement missed 14 of the 25 reference hits, including the slider. Both models failed the Seraphim head query. Preserve the failure. This test measures lookup outcomes only. Re-run the slider consumer for recoil and [T13](../T13/README.md) for firing before claiming a change in physical behavior.
