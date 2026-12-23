SurfaceFormations={'AttackFormation'}
AirFormations={}

-- The engine supplies a zero-based table. Fill an eight-unit rank from
-- the center out, keeping the reconnaissance screen on the two wings.
function AttackFormation(units)
    local armor,total=0,0
    for _,unit in pairs(units) do
        total=total+1
        if EntityCategoryContains(categories.DIRECTFIRE,unit) then armor=armor+1 end
    end
    local slots={}
    for i=1,total do
        local lane=math.mod(i-1,8)
        local side=math.mod(lane,2)==0 and -1 or 1
        local eligible=i<=armor and categories.DIRECTFIRE or (categories.ALLUNITS-categories.DIRECTFIRE)
        slots[i]={side*(.5+math.floor(lane/2)),-math.floor((i-1)/8),eligible,0,true}
    end
    return slots
end
