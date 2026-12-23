-- Query public engine IDs only. No blueprint bodies or asset paths.
local ids=EntityCategoryGetUnitList(categories.ALLUNITS)
table.sort(ids)
for _,id in ipairs(ids) do LOG('REGISTERED '..id) end
local frames = categories.SALVAGEONLY
if frames then
    local remains=EntityCategoryGetUnitList(frames)
    table.sort(remains)
    for _,id in ipairs(remains) do LOG('SALVAGEONLY '..id) end
end
