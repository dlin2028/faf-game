-- Check passive income, overflow, spending, armour, repairs and moving units.
local worker = CreateUnitHPR('uel0105', 1, 48, 10, 128, 0, 0, 0)
local opponent = CreateUnitHPR('uel0105', 2, 208, 10, 128, 0, 0, 0)
local generator = CreateUnitHPR('ueb1101', 1, 60, 10, 150, 0, 0, 0)
local cell = CreateUnitHPR('ueb1105', 1, 90, 10, 150, 0, 0, 0)
local silo = CreateUnitHPR('ueb1106', 1, 120, 10, 150, 0, 0, 0)
local grid = GetArmyBrain(1)

local function waitUntil(t)
    while GetGameTick() < t do coroutine.yield(1) end
end

local function audit(t)
    waitUntil(t)
    LOG(string.format('AUDIT tick=%d stored=%.9g,%.9g health=%.9g,%.9g',
        GetGameTick(), grid:GetEconomyStored('MASS'), grid:GetEconomyStored('ENERGY'),
        worker:GetHealth(), opponent:GetHealth()))
end

ForkThread(function()
    audit(10)
    grid:GiveResource('MASS', 800)
    IssueMove({worker}, {192,10,128})
    IssueMove({opponent}, {64,10,128})
    for i=1,4 do
        waitUntil(i*100)
        Damage(opponent, worker:GetPosition(), worker, 30, 'Normal')
        audit(i*100)
    end
    waitUntil(500)
    worker:AdjustHealth(worker, 120)
    audit(500)
    audit(1000)
    audit(2500)
    waitUntil(2600)
    grid:TakeResource('MASS', 100)
    grid:TakeResource('ENERGY', 500)
    audit(2600)
    local pos = worker:GetPosition()
    local stone = CreatePropHPR('/env/evergreen/props/rocks/rock01_prop.bp',
        pos[1]+2, pos[2], pos[3], 0, 0, 0)
    IssueReclaim({worker}, stone)
    audit(2610)
    audit(2700)
    audit(3000)
    EndGame()
end)
