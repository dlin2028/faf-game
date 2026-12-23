-- Read values after the engine has applied defaults and game initialization.
-- Keep descriptive text, scripts, asset paths and object references out.
local ids=EntityCategoryGetUnitList(categories.ALLUNITS)
table.sort(ids)
local function emit(id,index,object,columns)
    local record={}
    for _,path in ipairs(columns) do
        local value=object
        for _,key in ipairs(path) do
            if type(value)~='table' then value=nil break end
            value=value[key]
        end
        if type(value)=='number' then
            table.insert(record,string.format('%.17g',value))
        elseif type(value)=='boolean' then
            table.insert(record,tostring(value))
        elseif path[1]=='BallisticArc' and type(value)=='string' and string.find(value,'^RULEUBA_%a+$') then
            table.insert(record,value)
        elseif value==nil then table.insert(record,'-')
        else table.insert(record,'?') end
    end
    LOG('VALUES '..id..' '..index..' '..table.concat(record,' '))
end
for _,id in ipairs(ids) do
    local bp=assert(GetUnitBlueprintByName(id))
    local guns=bp.Weapon or {}
    LOG('SLOTS '..id..' '..table.getn(guns))
    emit(id,0,bp,unitFields)
    for index,w in ipairs(guns) do emit(id,index,w,weaponFields) end
end
