-- The same 12 objects and starting orders are used for both visual runs.
-- These actors use only IDs available on both sides of this comparison.
local units={}
for army=1,2 do
    local dir=army==1 and 1 or -1
    local function add(id,x,z)
        return CreateUnitHPR(id,army,128-x*dir,10,128+z,0,0,0)
    end
    units[army]=add('uel0001',8,0)
    units[army]:SetFireState(1)
    add('ueb0101',13.5,0.5)
    add('ueb1101',13.5,-4.5)
    add('ueb1101',10.5,-4.5)
    add('ueb1103',10.5,4.5)
    local worker=add('uel0105',8,-5)
    IssueMove({worker},{128-7*dir,10,134})
    IssueMove({worker},{128-12*dir,10,134})
end
ForkThread(function()
    while GetGameTick()<75 do coroutine.yield(1) end
    IssueMove({units[1]},{123,10,131})
    IssueMove({units[2]},{133,10,125})
    while GetGameTick()<110 do coroutine.yield(1) end
    for i,u in ipairs(units) do
        u:SetFireState(0)
        IssueAttack({u},units[3-i])
    end
    while GetGameTick()<175 do coroutine.yield(1) end
    for i,u in ipairs(units) do
        LOG(string.format('SHOWCASE army=%d hp=%d',i,u:GetHealth()))
    end
end)
